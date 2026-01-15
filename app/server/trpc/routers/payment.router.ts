import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, procedure } from '../trpc';
import { savedPaymentMethods } from '../../../db/schema';
import { eq } from 'drizzle-orm';

export const paymentRouter = router({
  // Get all saved payment methods for current user
  getSavedPaymentMethods: procedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'User must be signed in',
      });
    }

    return await ctx.db
      .select()
      .from(savedPaymentMethods)
      .where(eq(savedPaymentMethods.userId, ctx.user.id));
  }),

  // Get single payment method by ID
  getSavedPaymentMethod: procedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User must be signed in',
        });
      }

      const [method] = await ctx.db
        .select()
        .from(savedPaymentMethods)
        .where(eq(savedPaymentMethods.id, input.id));

      if (!method || method.userId !== ctx.user.id) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Payment method not found',
        });
      }

      return method;
    }),

  // Add new payment method (via Stripe SetupIntent)
  addPaymentMethod: procedure
    .input(z.object({
      stripePaymentMethodId: z.string(),
      type: z.enum(['card', 'bank_account']),
      last4: z.string().length(4),
      brand: z.string().optional(),
      expMonth: z.string().length(2).optional(),
      expYear: z.string().length(4).optional(),
      isDefault: z.boolean().default(false),
    }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User must be signed in',
        });
      }

      // If this is the first payment method, make it default
      const existing = await ctx.db
        .select()
        .from(savedPaymentMethods)
        .where(eq(savedPaymentMethods.userId, ctx.user.id));

      const isDefault = existing.length === 0 || input.isDefault;

      // If setting as default, clear other defaults
      if (isDefault) {
        await ctx.db
          .update(savedPaymentMethods)
          .set({ isDefault: false })
          .where(eq(savedPaymentMethods.userId, ctx.user.id));
      }

      const [method] = await ctx.db
        .insert(savedPaymentMethods)
        .values({
          ...input,
          userId: ctx.user.id,
          isDefault,
        })
        .returning();

      return method;
    }),

  // Remove payment method
  removePaymentMethod: procedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User must be signed in',
        });
      }

      // Verify ownership
      const [existing] = await ctx.db
        .select()
        .from(savedPaymentMethods)
        .where(eq(savedPaymentMethods.id, input.id));

      if (!existing || existing.userId !== ctx.user.id) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Payment method not found',
        });
      }

      const wasDefault = existing.isDefault;

      await ctx.db
        .delete(savedPaymentMethods)
        .where(eq(savedPaymentMethods.id, input.id));

      // If was default, set another as default
      if (wasDefault) {
        const [nextMethod] = await ctx.db
          .select()
          .from(savedPaymentMethods)
          .where(eq(savedPaymentMethods.userId, ctx.user.id))
          .limit(1);

        if (nextMethod) {
          await ctx.db
            .update(savedPaymentMethods)
            .set({ isDefault: true })
            .where(eq(savedPaymentMethods.id, nextMethod.id));
        }
      }

      return { success: true };
    }),

  // Set payment method as default
  setDefaultPaymentMethod: procedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User must be signed in',
        });
      }

      // Verify ownership
      const [existing] = await ctx.db
        .select()
        .from(savedPaymentMethods)
        .where(eq(savedPaymentMethods.id, input.id));

      if (!existing || existing.userId !== ctx.user.id) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Payment method not found',
        });
      }

      // Clear all defaults for this user
      await ctx.db
        .update(savedPaymentMethods)
        .set({ isDefault: false })
        .where(eq(savedPaymentMethods.userId, ctx.user.id));

      // Set this one as default
      const [updated] = await ctx.db
        .update(savedPaymentMethods)
        .set({ isDefault: true })
        .where(eq(savedPaymentMethods.id, input.id))
        .returning();

      return updated;
    }),
});
