import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, procedure } from '../trpc';
import { addresses, type Address } from '../../../db/schema';
import { eq } from 'drizzle-orm';

// Address input validation schema
const addressInputSchema = z.object({
  type: z.enum(['shipping', 'billing', 'both']),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  street1: z.string().min(1, 'Street address is required'),
  street2: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  zipCode: z.string().min(1, 'ZIP code is required'),
  country: z.string().default('US'),
  phone: z.string().min(1, 'Phone number is required'),
});

export const addressRouter = router({
  // Get all addresses for current user
  getAddresses: procedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'User must be signed in',
      });
    }

    return await ctx.db
      .select()
      .from(addresses)
      .where(eq(addresses.userId, ctx.user.id));
  }),

  // Get single address by ID
  getAddress: procedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User must be signed in',
        });
      }

      const [address] = await ctx.db
        .select()
        .from(addresses)
        .where(eq(addresses.id, input.id));

      if (!address || address.userId !== ctx.user.id) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Address not found',
        });
      }

      return address;
    }),

  // Create new address
  createAddress: procedure
    .input(addressInputSchema)
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'User must be signed in',
        });
      }

      const [address] = await ctx.db
        .insert(addresses)
        .values({
          ...input,
          userId: ctx.user.id,
          isDefault: 0, // Will be set to default by setDefaultAddress if needed
        })
        .returning();

      return address;
    }),

  // Update existing address
  updateAddress: procedure
    .input(z.object({
      id: z.string().uuid(),
      ...addressInputSchema.shape,
    }))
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
        .from(addresses)
        .where(eq(addresses.id, input.id));

      if (!existing || existing.userId !== ctx.user.id) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Address not found',
        });
      }

      const [updated] = await ctx.db
        .update(addresses)
        .set({
          type: input.type,
          firstName: input.firstName,
          lastName: input.lastName,
          street1: input.street1,
          street2: input.street2,
          city: input.city,
          state: input.state,
          zipCode: input.zipCode,
          country: input.country,
          phone: input.phone,
          updatedAt: new Date(),
        })
        .where(eq(addresses.id, input.id))
        .returning();

      return updated;
    }),

  // Delete address
  deleteAddress: procedure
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
        .from(addresses)
        .where(eq(addresses.id, input.id));

      if (!existing || existing.userId !== ctx.user.id) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Address not found',
        });
      }

      await ctx.db.delete(addresses).where(eq(addresses.id, input.id));

      return { success: true };
    }),

  // Set default address
  setDefaultAddress: procedure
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
        .from(addresses)
        .where(eq(addresses.id, input.id));

      if (!existing || existing.userId !== ctx.user.id) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Address not found',
        });
      }

      // Clear all defaults for this user
      await ctx.db
        .update(addresses)
        .set({ isDefault: 0 })
        .where(eq(addresses.userId, ctx.user.id));

      // Set this one as default
      const [updated] = await ctx.db
        .update(addresses)
        .set({ isDefault: 1 })
        .where(eq(addresses.id, input.id))
        .returning();

      return updated;
    }),
});
