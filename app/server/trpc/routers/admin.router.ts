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
} from '../../../db/schema';
import { eq, and, desc, gte, lte, ilike, or } from 'drizzle-orm';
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
});
