import { z } from 'zod';
import { router, procedure } from '../trpc';
import { productViews, wishlists, orders, orderItems, products, addresses } from '../../../db/schema';
import { eq, desc, and, count } from 'drizzle-orm';

const trackProductViewSchema = z.object({
  productId: z.string().uuid()
});

export const dashboardRouter = router({
  // Get all dashboard data: recent views, recent orders, and counts
  getDashboardData: procedure
    .query(async ({ ctx }) => {
      if (!ctx.user?.id) {
        throw new Error('Not authenticated');
      }

      const userId = ctx.user.id;

      // Get 5 most recent product views with product details
      const recentViewsData = await ctx.db
        .select({
          productView: productViews,
          product: products
        })
        .from(productViews)
        .leftJoin(products, eq(productViews.productId, products.id))
        .where(eq(productViews.userId, userId))
        .orderBy(desc(productViews.viewedAt))
        .limit(5);

      const recentViews = recentViewsData.map(({ product, productView }) => ({
        id: productView.id,
        product: product!,
        viewedAt: productView.viewedAt
      }));

      // Get 3 most recent orders with their items
      const recentOrdersData = await ctx.db
        .select()
        .from(orders)
        .where(eq(orders.userId, userId))
        .orderBy(desc(orders.createdAt))
        .limit(3);

      const recentOrdersWithItems = await Promise.all(
        recentOrdersData.map(async (order) => {
          const items = await ctx.db
            .select()
            .from(orderItems)
            .where(eq(orderItems.orderId, order.id));
          return { order, items };
        })
      );

      // Get counts for stats
      const totalOrdersCount = await ctx.db
        .select({ count: count() })
        .from(orders)
        .where(eq(orders.userId, userId));

      const wishlistCount = await ctx.db
        .select({ count: count() })
        .from(wishlists)
        .where(eq(wishlists.userId, userId));

      const addressesCount = await ctx.db
        .select({ count: count() })
        .from(addresses)
        .where(eq(addresses.userId, userId));

      return {
        recentViews,
        recentOrders: recentOrdersWithItems,
        counts: {
          orders: totalOrdersCount[0]?.count ?? 0,
          wishlist: wishlistCount[0]?.count ?? 0,
          addresses: addressesCount[0]?.count ?? 0,
          payments: 0 // Will be implemented later with saved payments table
        }
      };
    }),

  // Track a product view
  trackProductView: procedure
    .input(trackProductViewSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user?.id) {
        throw new Error('Not authenticated');
      }

      try {
        await ctx.db.insert(productViews).values({
          userId: ctx.user.id,
          productId: input.productId,
          viewedAt: new Date()
        });
        return { success: true };
      } catch (error) {
        // Ignore duplicate view errors (user viewing same product multiple times is fine)
        return { success: true };
      }
    }),

  // Get recent product views
  getRecentViews: procedure
    .query(async ({ ctx }) => {
      if (!ctx.user?.id) {
        throw new Error('Not authenticated');
      }

      return await ctx.db
        .select({
          productView: productViews,
          product: products
        })
        .from(productViews)
        .leftJoin(products, eq(productViews.productId, products.id))
        .where(eq(productViews.userId, ctx.user.id))
        .orderBy(desc(productViews.viewedAt))
        .limit(5);
    })
});
