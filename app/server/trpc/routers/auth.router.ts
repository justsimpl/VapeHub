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
const PASSWORD_RESET_EXPIRY_MINUTES = 60; // 1 hour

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

  // Update user profile
  updateProfile: procedure
    .input(z.object({
      firstName: z.string().optional(),
      lastName: z.string().optional(),
      imageUrl: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User must be signed in',
        });
      }

      const [updatedUser] = await ctx.db
        .update(users)
        .set({
          firstName: input.firstName,
          lastName: input.lastName,
          imageUrl: input.imageUrl,
          updatedAt: new Date(),
        })
        .where(eq(users.id, ctx.user.id))
        .returning({
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          imageUrl: users.imageUrl,
          emailVerified: users.emailVerified,
          ageVerified: users.ageVerified,
          role: users.role,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
        });

      return updatedUser;
    }),

  // Change password
  changePassword: procedure
    .input(z.object({
      currentPassword: z.string().min(1, 'Current password is required'),
      newPassword: z.string().min(8, 'Password must be at least 8 characters'),
      confirmPassword: z.string().min(1, 'Confirm password is required'),
    }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User must be signed in',
        });
      }

      if (input.newPassword !== input.confirmPassword) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Passwords do not match',
        });
      }

      // Get user with password hash
      const [user] = await ctx.db
        .select()
        .from(users)
        .where(eq(users.id, ctx.user.id))
        .limit(1);

      if (!user || !user.passwordHash) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User does not have a password set',
        });
      }

      // Verify current password
      const isValid = await bcrypt.compare(input.currentPassword, user.passwordHash);
      if (!isValid) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Current password is incorrect',
        });
      }

      // Hash new password
      const newPasswordHash = await bcrypt.hash(input.newPassword, SALT_ROUNDS);

      // Update password
      await ctx.db
        .update(users)
        .set({ passwordHash: newPasswordHash, updatedAt: new Date() })
        .where(eq(users.id, ctx.user.id));

      return { success: true };
    }),

  // Request password reset
  requestPasswordReset: procedure
    .input(z.object({
      email: z.string().email('Invalid email address'),
    }))
    .mutation(async ({ input, ctx }) => {
      // Find user by email
      const [user] = await ctx.db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, input.email.toLowerCase()))
        .limit(1);

      if (!user) {
        // Return success even if user doesn't exist (security best practice)
        return { success: true };
      }

      // Generate reset token
      const resetToken = generateEmailVerificationToken();
      const resetExpiry = new Date(Date.now() + PASSWORD_RESET_EXPIRY_MINUTES * 60 * 1000);

      // Store reset token in database
      await ctx.db
        .update(users)
        .set({
          passwordResetToken: resetToken,
          passwordResetExpiry: resetExpiry,
        })
        .where(eq(users.id, user.id));

      // TODO: Send reset email with token
      // For now, we'll just return the token in development
      return { success: true, resetToken: process.env.NODE_ENV === 'development' ? resetToken : undefined };
    }),

  // Reset password with token
  resetPassword: procedure
    .input(z.object({
      token: z.string().min(1, 'Reset token is required'),
      newPassword: z.string().min(8, 'Password must be at least 8 characters'),
      confirmPassword: z.string().min(1, 'Confirm password is required'),
    }))
    .mutation(async ({ input, ctx }) => {
      if (input.newPassword !== input.confirmPassword) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Passwords do not match',
        });
      }

      // Find user with this reset token
      const [user] = await ctx.db
        .select()
        .from(users)
        .where(eq(users.passwordResetToken, input.token))
        .limit(1);

      if (!user) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Invalid or expired reset token',
        });
      }

      // Check if token is expired
      if (!user.passwordResetExpiry || user.passwordResetExpiry < new Date()) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Reset token has expired',
        });
      }

      // Hash new password
      const newPasswordHash = await bcrypt.hash(input.newPassword, SALT_ROUNDS);

      // Update password and clear reset token
      await ctx.db
        .update(users)
        .set({
          passwordHash: newPasswordHash,
          passwordResetToken: null,
          passwordResetExpiry: null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id));

      return { success: true };
    }),
});
