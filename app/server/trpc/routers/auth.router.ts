import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { router, procedure } from '../trpc';
import { users, sessions, type SafeUser } from '../../../db/schema';
import { eq } from 'drizzle-orm';
import { SESSION_COOKIE_NAME } from '../context';

const SALT_ROUNDS = 12;
const SESSION_EXPIRY_DAYS = 7;
const EMAIL_VERIFICATION_EXPIRY_MINUTES = 24 * 60; // 24 hours

// Use SameSite=Lax in development (HTTP), SameSite=None; Secure in production (HTTPS)
const isProduction = process.env.NODE_ENV === 'production';
const sameSiteAttr = isProduction ? 'SameSite=None; Secure' : 'SameSite=Lax';

// Generate a secure random token
function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

// Generate email verification token
function generateEmailVerificationToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

// Create session cookie header
function createSessionCookie(token: string, maxAge: number): string {
  return `${SESSION_COOKIE_NAME}=${token}; Path=/; HttpOnly; ${sameSiteAttr}; Max-Age=${maxAge}`;
}

// Clear session cookie header
function clearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; ${sameSiteAttr}; Max-Age=0`;
}

export const authRouter = router({
  // Get current session/user
  me: procedure.query(({ ctx }): { user: SafeUser | null; isSignedIn: boolean } => {
    return {
      user: ctx.user,
      isSignedIn: ctx.user !== null,
    };
  }),

  // Sign up a new user
  signup: procedure
    .input(z.object({
      email: z.string().email('Invalid email address'),
      password: z.string().min(8, 'Password must be at least 8 characters'),
      firstName: z.string().optional(),
      lastName: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      // Check if user already exists
      const existing = await ctx.db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, input.email.toLowerCase()))
        .limit(1);

      if (existing.length > 0) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'An account with this email already exists',
        });
      }

      // Hash password
      const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

      // Create email verification token
      const verificationToken = generateEmailVerificationToken();
      const verificationExpiry = new Date(Date.now() + EMAIL_VERIFICATION_EXPIRY_MINUTES * 60 * 1000);

      // Create user
      const [newUser] = await ctx.db
        .insert(users)
        .values({
          email: input.email.toLowerCase(),
          passwordHash,
          firstName: input.firstName,
          lastName: input.lastName,
          imageUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(input.email)}`,
          emailVerificationToken: verificationToken,
          emailVerificationExpiry: verificationExpiry,
        })
        .returning({
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          imageUrl: users.imageUrl,
          emailVerified: users.emailVerified,
          emailVerificationToken: users.emailVerificationToken,
          emailVerificationExpiry: users.emailVerificationExpiry,
          ageVerified: users.ageVerified,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
        });

      // Create temporary session for email verification flow
      const token = generateSessionToken();
      const expiresAt = new Date(Date.now() + SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

      await ctx.db.insert(sessions).values({
        userId: newUser.id,
        token,
        expiresAt,
      });

      return {
        user: newUser,
        sessionCookie: createSessionCookie(token, SESSION_EXPIRY_DAYS * 24 * 60 * 60),
      };
    }),

  // Log in an existing user
  login: procedure
    .input(z.object({
      email: z.string().email('Invalid email address'),
      password: z.string().min(1, 'Password is required'),
    }))
    .mutation(async ({ input, ctx }) => {
      // Find user by email
      const [user] = await ctx.db
        .select()
        .from(users)
        .where(eq(users.email, input.email.toLowerCase()))
        .limit(1);

      if (!user || !user.passwordHash) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid email or password',
        });
      }

      // Verify password
      const isValid = await bcrypt.compare(input.password, user.passwordHash);
      if (!isValid) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid email or password',
        });
      }

      // Create session
      const token = generateSessionToken();
      const expiresAt = new Date(Date.now() + SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

      await ctx.db.insert(sessions).values({
        userId: user.id,
        token,
        expiresAt,
      });

      // Return user without password hash
      const safeUser: SafeUser = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        imageUrl: user.imageUrl,
        emailVerified: user.emailVerified,
        emailVerificationToken: user.emailVerificationToken,
        emailVerificationExpiry: user.emailVerificationExpiry,
        ageVerified: user.ageVerified,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      };

      return {
        user: safeUser,
        sessionCookie: createSessionCookie(token, SESSION_EXPIRY_DAYS * 24 * 60 * 60),
      };
    }),

  // Log out (invalidate session)
  logout: procedure.mutation(async ({ ctx }) => {
    if (ctx.sessionToken) {
      // Delete the session from database
      await ctx.db
        .delete(sessions)
        .where(eq(sessions.token, ctx.sessionToken));
    }

    return {
      success: true,
      sessionCookie: clearSessionCookie(),
    };
  }),

  // Verify email with token from URL or manual code
  verifyEmail: procedure
    .input(z.object({
      token: z.string().min(1, 'Verification token is required'),
    }))
    .mutation(async ({ input, ctx }) => {
      // Find user with this verification token
      const [user] = await ctx.db
        .select()
        .from(users)
        .where(eq(users.emailVerificationToken, input.token))
        .limit(1);

      if (!user) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Invalid or expired verification token',
        });
      }

      // Check if token is expired
      if (!user.emailVerificationExpiry || user.emailVerificationExpiry < new Date()) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Verification token has expired',
        });
      }

      // Mark email as verified
      await ctx.db
        .update(users)
        .set({
          emailVerified: new Date(),
          emailVerificationToken: null,
          emailVerificationExpiry: null,
        })
        .where(eq(users.id, user.id));

      return { success: true };
    }),

  // Verify age - marks user as age verified
  verifyAge: procedure.mutation(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'User must be signed in',
      });
    }

    await ctx.db
      .update(users)
      .set({ ageVerified: new Date() })
      .where(eq(users.id, ctx.user.id));

    return { success: true };
  }),

  // Check verification status
  getVerificationStatus: procedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      return {
        emailVerified: false,
        ageVerified: false,
      };
    }

    const [user] = await ctx.db
      .select({
        emailVerified: users.emailVerified,
        ageVerified: users.ageVerified,
      })
      .from(users)
      .where(eq(users.id, ctx.user.id))
      .limit(1);

    return {
      emailVerified: !!user?.emailVerified,
      ageVerified: !!user?.ageVerified,
    };
  }),
});
