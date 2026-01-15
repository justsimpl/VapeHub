import { z } from 'zod';
import { router, procedure } from '../trpc';
import {
  orders,
  orderItems,
  users,
  shipments,
  addresses,
  products,
  productVariants,
  activityLogs,
} from '../../../db/schema';
import { eq, and, desc, gte, lte, ilike, or, sql } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

function ensureAdmin(ctx: any) {
  if (!ctx.user?.id) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Must be logged in' });
  }
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
  }
  return ctx.user.id;
}

const getAllOrdersSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(10),
  status: z.string().optional(),
  fulfillmentType: z.string().optional(),
  paymentMethod: z.string().optional(),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
  search: z.string().optional(), // Search by order ID, customer name, email, tracking number
  sortBy: z.string().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

const initiateRefundSchema = z.object({
  orderId: z.string().uuid(),
  amount: z.number().min(0),
  reason: z.string(),
});

export const adminRouter = router({
  // Get all orders with advanced filtering
  getAllOrders: procedure
    .input(getAllOrdersSchema)
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const filters = [];

      // Status filter
      if (input.status) {
        filters.push(eq(orders.status, input.status));
      }

      // Fulfillment type filter
      if (input.fulfillmentType) {
        filters.push(eq(orders.fulfillmentType, input.fulfillmentType));
      }

      // Payment method filter
      if (input.paymentMethod) {
        filters.push(eq(orders.paymentMethod, input.paymentMethod));
      }

      // Date range filters
      if (input.startDate) {
        filters.push(gte(orders.createdAt, input.startDate));
      }
      if (input.endDate) {
        filters.push(lte(orders.createdAt, input.endDate));
      }

      // Get all orders with user and shipment data
      const whereClause = filters.length > 0 ? and(...filters) : undefined;

      const countResult = await ctx.db
        .select()
        .from(orders)
        .where(whereClause);
      const total = countResult.length;

      // Get paginated results
      const offset = (input.page - 1) * input.limit;
      const orderResults = await ctx.db
        .select({
          order: orders,
          user: users,
          shipment: shipments,
        })
        .from(orders)
        .innerJoin(users, eq(orders.userId, users.id))
        .leftJoin(shipments, eq(orders.id, shipments.orderId))
        .where(whereClause)
        .limit(input.limit)
        .offset(offset);

      // Apply search filter in memory if provided
      let filtered = orderResults;
      if (input.search) {
        const searchTerm = input.search.toLowerCase();
        filtered = orderResults.filter((r) => {
          const firstName = r.user.firstName?.toLowerCase() || '';
          const lastName = r.user.lastName?.toLowerCase() || '';
          const email = r.user.email.toLowerCase();
          const orderId = r.order.id.toLowerCase();
          const trackingNum = r.shipment?.trackingNumber?.toLowerCase() || '';

          return (
            firstName.includes(searchTerm) ||
            lastName.includes(searchTerm) ||
            email.includes(searchTerm) ||
            orderId.includes(searchTerm) ||
            trackingNum.includes(searchTerm)
          );
        });
      }

      return {
        orders: filtered.map((r) => ({
          ...r.order,
          customerName: `${r.user.firstName || ''} ${r.user.lastName || ''}`.trim(),
          customerEmail: r.user.email,
          trackingNumber: r.shipment?.trackingNumber || null,
        })),
        total: filtered.length,
        page: input.page,
        limit: input.limit,
        totalPages: Math.ceil(filtered.length / input.limit),
      };
    }),

  // Get order stats for dashboard
  getOrderStats: procedure
    .query(async ({ ctx }) => {
      ensureAdmin(ctx);

      const allOrders = await ctx.db.select().from(orders);

      const stats = {
        total: allOrders.length,
        pending: allOrders.filter((o) => o.status === 'pending').length,
        processing: allOrders.filter((o) => o.status === 'processing').length,
        shipped: allOrders.filter((o) => o.status === 'shipped').length,
        delivered: allOrders.filter((o) => o.status === 'delivered').length,
        cancelled: allOrders.filter((o) => o.status === 'cancelled').length,
      };

      return stats;
    }),

  // Initiate refund
  initiateRefund: procedure
    .input(initiateRefundSchema)
    .mutation(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      // Get order
      const order = await ctx.db
        .select()
        .from(orders)
        .where(eq(orders.id, input.orderId))
        .limit(1);

      if (order.length === 0) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Order not found',
        });
      }

      // Update order status to refunded/cancelled
      await ctx.db
        .update(orders)
        .set({
          status: 'cancelled',
          updatedAt: new Date(),
        })
        .where(eq(orders.id, input.orderId));

      // In a real implementation, this would:
      // 1. Process refund through Stripe
      // 2. Create refund transaction record
      // 3. Send refund notification to customer

      return { success: true };
    }),

  // Get all users (for user management context)
  getAllUsers: procedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
        search: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      // Build filters
      const filters = [];

      // Search filter
      if (input.search) {
        const searchTerm = `%${input.search}%`;
        filters.push(
          or(
            ilike(users.firstName, searchTerm),
            ilike(users.lastName, searchTerm),
            ilike(users.email, searchTerm)
          )
        );
      }

      const whereClause = filters.length > 0 ? and(...filters) : undefined;

      // Get total count
      const countResult = await ctx.db
        .select()
        .from(users)
        .where(whereClause);
      const total = countResult.length;

      // Apply pagination
      const offset = (input.page - 1) * input.limit;
      const userList = await ctx.db
        .select()
        .from(users)
        .where(whereClause)
        .limit(input.limit)
        .offset(offset);

      return {
        users: userList.map((u) => ({
          id: u.id,
          email: u.email,
          firstName: u.firstName,
          lastName: u.lastName,
          role: u.role,
          createdAt: u.createdAt,
        })),
        total,
        page: input.page,
        limit: input.limit,
        totalPages: Math.ceil(total / input.limit),
      };
    }),

  // Get dashboard statistics
  getDashboardStats: procedure
    .query(async ({ ctx }) => {
      ensureAdmin(ctx);

      // Get today's date at midnight
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      // Total revenue and order count
      const allOrders = await ctx.db.select().from(orders);
      const totalRevenue = allOrders.reduce((sum, order) => {
        return sum + parseFloat(order.total.toString());
      }, 0);

      // Orders today
      const ordersToday = allOrders.filter(
        (o) => new Date(o.createdAt).getTime() >= todayStart.getTime()
      );
      const revenueToday = ordersToday.reduce((sum, order) => {
        return sum + parseFloat(order.total.toString());
      }, 0);

      // Customer count
      const customerList = await ctx.db.select().from(users).where(eq(users.role, 'customer'));
      const totalCustomers = customerList.length;

      // Average order value
      const averageOrderValue = allOrders.length > 0 ? totalRevenue / allOrders.length : 0;

      return {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        totalOrders: allOrders.length,
        totalCustomers,
        ordersToday: ordersToday.length,
        revenueToday: Math.round(revenueToday * 100) / 100,
        averageOrderValue: Math.round(averageOrderValue * 100) / 100,
      };
    }),

  // Get revenue analytics data for chart (last 30 days)
  getRevenueAnalytics: procedure
    .query(async ({ ctx }) => {
      ensureAdmin(ctx);

      const allOrders = await ctx.db.select().from(orders);

      // Group by date
      const revenueByDate: Record<string, number> = {};
      allOrders.forEach((order) => {
        const date = new Date(order.createdAt);
        const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD
        if (!revenueByDate[dateStr]) {
          revenueByDate[dateStr] = 0;
        }
        revenueByDate[dateStr] += parseFloat(order.total.toString());
      });

      // Generate last 30 days
      const last30Days = [];
      for (let i = 29; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        last30Days.push({
          date: dateStr,
          revenue: Math.round((revenueByDate[dateStr] || 0) * 100) / 100,
        });
      }

      return last30Days;
    }),

  // Get low stock products
  getLowStockProducts: procedure
    .input(
      z.object({
        threshold: z.number().default(10),
        limit: z.number().min(1).max(50).default(20),
      })
    )
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const lowStockProducts = await ctx.db
        .select()
        .from(products)
        .where(sql`${products.inventory} <= ${input.threshold}`)
        .limit(input.limit);

      return lowStockProducts.map((p) => ({
        id: p.id,
        name: p.name,
        inventory: p.inventory,
        price: parseFloat(p.price.toString()),
        thumbnailUrl: p.thumbnailUrl,
        critical: p.inventory < 5,
      }));
    }),

  // Get recent activity feed
  getRecentActivity: procedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const recentActivities = await ctx.db
        .select({
          activity: activityLogs,
          user: users,
        })
        .from(activityLogs)
        .leftJoin(users, eq(activityLogs.userId, users.id))
        .orderBy(desc(activityLogs.createdAt))
        .limit(input.limit);

      return recentActivities.map((record) => ({
        id: record.activity.id,
        action: record.activity.action,
        entityType: record.activity.entityType,
        entityId: record.activity.entityId,
        metadata: record.activity.metadata,
        timestamp: record.activity.createdAt,
        userName: record.user
          ? `${record.user.firstName || ''} ${record.user.lastName || ''}`.trim() ||
            record.user.email
          : 'System',
        userEmail: record.user?.email,
      }));
    }),

  // Get user activity summary
  getUserActivitySummary: procedure
    .query(async ({ ctx }) => {
      ensureAdmin(ctx);

      const allUsers = await ctx.db.select().from(users);
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);

      const monthAgo = new Date();
      monthAgo.setDate(monthAgo.getDate() - 30);

      // New users
      const newUsersToday = allUsers.filter(
        (u) => new Date(u.createdAt).getTime() >= todayStart.getTime()
      ).length;

      const newUsersThisWeek = allUsers.filter(
        (u) => new Date(u.createdAt).getTime() >= weekAgo.getTime()
      ).length;

      const newUsersThisMonth = allUsers.filter(
        (u) => new Date(u.createdAt).getTime() >= monthAgo.getTime()
      ).length;

      // Active users (users with orders in last 7 days)
      const allOrders = await ctx.db.select().from(orders);
      const userIdsWithOrders = new Set(
        allOrders
          .filter((o) => new Date(o.createdAt).getTime() >= weekAgo.getTime())
          .map((o) => o.userId)
      );
      const activeUsers = userIdsWithOrders.size;

      const totalUsers = allUsers.length;

      return {
        newUsersToday,
        newUsersWeek: newUsersThisWeek,
        newUsersMonth: newUsersThisMonth,
        activeUsers,
        totalUsers,
        growthTrend: totalUsers > 0 ? ((newUsersThisMonth / totalUsers) * 100).toFixed(1) : '0',
      };
    }),
});
