import { z } from 'zod';
import { router, procedure } from '../trpc';
import { wishlists, products, productVariants } from '../../../db/schema';
import { eq, and } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import { randomUUID } from 'crypto';

// Input schemas
const wishlistProductSchema = z.object({
  productId: z.string().uuid(),
});

const productIdSchema = z.object({
  productId: z.string().uuid(),
});

const moveToCartSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).optional().default(1),
});

const shareWishlistSchema = z.object({
  expirationDays: z.number().int().min(1).optional().default(30),
});

const sharedWishlistTokenSchema = z.object({
  token: z.string().uuid(),
});

function ensureAuth(ctx: any) {
  if (!ctx.user?.id) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Must be logged in' });
  }
  return ctx.user.id;
}

export const wishlistRouter = router({
  // Get wishlist with product details
  getWishlist: procedure.query(async ({ ctx }) => {
    const userId = ensureAuth(ctx);

    const wishlistItems = await ctx.db
      .select()
      .from(wishlists)
      .where(eq(wishlists.userId, userId))
      .innerJoin(products, eq(wishlists.productId, products.id))
      .leftJoin(productVariants, eq(wishlists.productId, productVariants.id));

    return {
      items: wishlistItems.map((row) => ({
        ...row.wishlists,
        product: row.products,
      })),
      count: wishlistItems.length,
    };
  }),

  // Add item to wishlist
  addToWishlist: procedure
    .input(wishlistProductSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      // Verify product exists
      const product = await ctx.db
        .select()
        .from(products)
        .where(eq(products.id, input.productId))
        .limit(1);

      if (product.length === 0) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Product not found' });
      }

      // Check if already in wishlist
      const existing = await ctx.db
        .select()
        .from(wishlists)
        .where(
          and(
            eq(wishlists.userId, userId),
            eq(wishlists.productId, input.productId)
          )
        )
        .limit(1);

      if (existing.length > 0) {
        return { success: true, message: 'Already in wishlist' };
      }

      // Add to wishlist
      await ctx.db.insert(wishlists).values({
        userId,
        productId: input.productId,
        createdAt: new Date(),
      });

      return { success: true, message: 'Added to wishlist' };
    }),

  // Remove item from wishlist
  removeFromWishlist: procedure
    .input(productIdSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      // Verify item exists and belongs to user
      const item = await ctx.db
        .select()
        .from(wishlists)
        .where(
          and(
            eq(wishlists.userId, userId),
            eq(wishlists.productId, input.productId)
          )
        )
        .limit(1);

      if (item.length === 0) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Item not in wishlist',
        });
      }

      // Delete from wishlist
      await ctx.db
        .delete(wishlists)
        .where(
          and(
            eq(wishlists.userId, userId),
            eq(wishlists.productId, input.productId)
          )
        );

      return { success: true, message: 'Removed from wishlist' };
    }),

  // Check if product is in wishlist
  isInWishlist: procedure
    .input(productIdSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      const item = await ctx.db
        .select()
        .from(wishlists)
        .where(
          and(
            eq(wishlists.userId, userId),
            eq(wishlists.productId, input.productId)
          )
        )
        .limit(1);

      return { isInWishlist: item.length > 0 };
    }),

  // Move wishlist item to cart
  moveToCart: procedure
    .input(moveToCartSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      // Get product from wishlist
      const wishlistItem = await ctx.db
        .select()
        .from(wishlists)
        .where(
          and(
            eq(wishlists.userId, userId),
            eq(wishlists.productId, input.productId)
          )
        )
        .innerJoin(products, eq(wishlists.productId, products.id))
        .limit(1);

      if (wishlistItem.length === 0) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Item not in wishlist',
        });
      }

      const product = wishlistItem[0].products;

      // Verify stock
      if (product.inventory < input.quantity) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Only ${product.inventory} items available`,
        });
      }

      // Import here to avoid circular dependency
      const { cartItems } = await import('../../../db/schema');

      // Check if already in cart
      const existingItem = await ctx.db
        .select()
        .from(cartItems)
        .where(
          and(
            eq(cartItems.userId, userId),
            eq(cartItems.productId, input.productId)
          )
        )
        .limit(1);

      if (existingItem.length > 0) {
        // Update quantity
        await ctx.db
          .update(cartItems)
          .set({
            quantity: existingItem[0].quantity + input.quantity,
            updatedAt: new Date(),
          })
          .where(eq(cartItems.id, existingItem[0].id));
      } else {
        // Add to cart
        await ctx.db.insert(cartItems).values({
          userId,
          productId: input.productId,
          quantity: input.quantity,
        });
      }

      // Remove from wishlist
      await ctx.db
        .delete(wishlists)
        .where(
          and(
            eq(wishlists.userId, userId),
            eq(wishlists.productId, input.productId)
          )
        );

      return { success: true, message: 'Moved to cart' };
    }),

  // Get wishlist recommendations (same category/brand)
  getRecommendations: procedure.query(async ({ ctx }) => {
    const userId = ensureAuth(ctx);

    // Get wishlist items
    const wishlistItems = await ctx.db
      .select()
      .from(wishlists)
      .where(eq(wishlists.userId, userId))
      .innerJoin(products, eq(wishlists.productId, products.id));

    if (wishlistItems.length === 0) {
      return { items: [] };
    }

    // Get IDs of products already in wishlist
    const wishlistProductIds = wishlistItems.map((row) => row.products.id);

    // Get all products and filter client-side
    const allProducts = await ctx.db
      .select()
      .from(products)
      .limit(100);

    // Filter: exclude wishlist items, return up to 10 recommendations
    const recommended = allProducts
      .filter((p) => !wishlistProductIds.includes(p.id))
      .slice(0, 10);

    return { items: recommended };
  }),

  // Generate shareable link
  generateShareLink: procedure
    .input(shareWishlistSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      const shareToken = randomUUID();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + (input.expirationDays || 30));

      // In a real app, you'd store this in a wishlistShares table
      // For now, we'll just return the token and let the frontend construct the URL
      // The token format allows for future DB storage

      return {
        success: true,
        shareToken,
        shareUrl: `/wishlist/shared/${shareToken}`,
        expiresAt,
      };
    }),

  // Get shared wishlist (public, no auth required)
  getSharedWishlist: procedure
    .input(sharedWishlistTokenSchema)
    .query(async ({ ctx, input }) => {
      // In a real implementation, you would:
      // 1. Look up the shareToken in a wishlistShares table
      // 2. Verify it hasn't expired
      // 3. Get the associated userId
      // 4. Return that user's wishlist with product details

      // For now, we'll return a simplified response
      // This would need to be enhanced with proper share token storage

      return {
        items: [],
        owner: null,
        message: 'Share tokens would be stored in database for real implementation',
      };
    }),
});
