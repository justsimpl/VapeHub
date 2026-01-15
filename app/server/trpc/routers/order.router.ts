import { z } from 'zod';
import { router, procedure } from '../trpc';
import {
  orders,
  orderItems,
  shipments,
  orderStatusHistory,
  deliveryTracking,
  addresses,
  products,
  productVariants,
} from '../../../db/schema';
import { eq, and, desc, gte, lte, or } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

function ensureAuth(ctx: any) {
  if (!ctx.user?.id) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Must be logged in' });
  }
  return ctx.user.id;
}

function ensureAdmin(ctx: any) {
  if (!ctx.user?.id) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Must be logged in' });
  }
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
  }
  return ctx.user.id;
}

const getOrdersSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(10),
  status: z.string().optional(),
  fulfillmentType: z.string().optional(),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
});

const updateOrderStatusSchema = z.object({
  orderId: z.string().uuid(),
  newStatus: z.string(),
  reason: z.string().optional(),
});

const addOrderNoteSchema = z.object({
  orderId: z.string().uuid(),
  note: z.string().min(1),
});

export const orderRouter = router({
  // Get paginated orders for customer
  getOrders: procedure
    .input(getOrdersSchema)
    .query(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      const filters = [eq(orders.userId, userId)];

      // Apply filters
      if (input.status) {
        filters.push(eq(orders.status, input.status));
      }
      if (input.fulfillmentType) {
        filters.push(eq(orders.fulfillmentType, input.fulfillmentType));
      }
      if (input.startDate) {
        filters.push(gte(orders.createdAt, input.startDate));
      }
      if (input.endDate) {
        filters.push(lte(orders.createdAt, input.endDate));
      }

      // Get total count
      const countResult = await ctx.db
        .select()
        .from(orders)
        .where(and(...filters));
      const total = countResult.length;

      // Get paginated results
      const offset = (input.page - 1) * input.limit;
      const paginatedOrders = await ctx.db
        .select()
        .from(orders)
        .where(and(...filters))
        .orderBy(desc(orders.createdAt))
        .limit(input.limit)
        .offset(offset);

      // Get item counts for each order
      const ordersWithItems = await Promise.all(
        paginatedOrders.map(async (order) => {
          const items = await ctx.db
            .select()
            .from(orderItems)
            .where(eq(orderItems.orderId, order.id))
            .innerJoin(products, eq(orderItems.productId, products.id));

          return {
            ...order,
            itemCount: items.length,
            items: items.slice(0, 3).map((item) => ({
              name: item.products.name,
              quantity: item.order_items.quantity,
              imageUrl: item.products.thumbnailUrl,
            })),
          };
        })
      );

      return {
        orders: ordersWithItems,
        total,
        page: input.page,
        limit: input.limit,
        totalPages: Math.ceil(total / input.limit),
      };
    }),

  // Get single order with all details
  getOrderById: procedure
    .input(z.object({ orderId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      const order = await ctx.db
        .select()
        .from(orders)
        .where(
          and(
            eq(orders.id, input.orderId),
            eq(orders.userId, userId)
          )
        )
        .limit(1);

      if (order.length === 0) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Order not found',
        });
      }

      // Get order items
      const items = await ctx.db
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, input.orderId))
        .innerJoin(products, eq(orderItems.productId, products.id))
        .leftJoin(productVariants, eq(orderItems.variantId, productVariants.id));

      // Get shipping address
      const shippingAddress = order[0].shippingAddressId
        ? await ctx.db
            .select()
            .from(addresses)
            .where(eq(addresses.id, order[0].shippingAddressId))
            .limit(1)
        : null;

      // Get shipment if exists
      const shipmentData = await ctx.db
        .select()
        .from(shipments)
        .where(eq(shipments.orderId, input.orderId))
        .limit(1);

      // Get delivery tracking if exists
      const deliveryData = await ctx.db
        .select()
        .from(deliveryTracking)
        .where(eq(deliveryTracking.orderId, input.orderId))
        .limit(1);

      // Get status history
      const statusHistory = await ctx.db
        .select()
        .from(orderStatusHistory)
        .where(eq(orderStatusHistory.orderId, input.orderId))
        .orderBy(orderStatusHistory.createdAt);

      return {
        order: order[0],
        items: items.map((row) => ({
          ...row.order_items,
          product: row.products,
          variant: row.product_variants,
        })),
        shippingAddress: shippingAddress?.[0] || null,
        shipment: shipmentData?.[0] || null,
        deliveryTracking: deliveryData?.[0] || null,
        statusHistory,
      };
    }),

  // Get order status history
  getOrderStatusHistory: procedure
    .input(z.object({ orderId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      // Verify user owns this order
      const order = await ctx.db
        .select()
        .from(orders)
        .where(
          and(
            eq(orders.id, input.orderId),
            eq(orders.userId, userId)
          )
        )
        .limit(1);

      if (order.length === 0) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Order not found',
        });
      }

      const history = await ctx.db
        .select()
        .from(orderStatusHistory)
        .where(eq(orderStatusHistory.orderId, input.orderId))
        .orderBy(orderStatusHistory.createdAt);

      return { statusHistory: history };
    }),

  // Admin: Update order status
  updateOrderStatus: procedure
    .input(updateOrderStatusSchema)
    .mutation(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      // Get current order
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

      const currentStatus = order[0].status;

      // Update order status
      await ctx.db
        .update(orders)
        .set({
          status: input.newStatus,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, input.orderId));

      // Add to status history
      await ctx.db.insert(orderStatusHistory).values({
        orderId: input.orderId,
        fromStatus: currentStatus,
        toStatus: input.newStatus,
        reason: input.reason,
      });

      return { success: true };
    }),

  // Admin: Add internal note to order
  addOrderNote: procedure
    .input(addOrderNoteSchema)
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

      // Append note to existing notes
      const currentNotes = order[0].notes || '';
      const timestamp = new Date().toISOString();
      const newNotes = currentNotes
        ? `${currentNotes}\n\n[${timestamp}] ${input.note}`
        : `[${timestamp}] ${input.note}`;

      await ctx.db
        .update(orders)
        .set({
          notes: newNotes,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, input.orderId));

      return { success: true };
    }),

  // Get tracking info for shipment
  getTrackingInfo: procedure
    .input(z.object({ orderId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      // Verify user owns this order
      const order = await ctx.db
        .select()
        .from(orders)
        .where(
          and(
            eq(orders.id, input.orderId),
            eq(orders.userId, userId)
          )
        )
        .limit(1);

      if (order.length === 0) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Order not found',
        });
      }

      const shipment = await ctx.db
        .select()
        .from(shipments)
        .where(eq(shipments.orderId, input.orderId))
        .limit(1);

      return {
        shipment: shipment?.[0] || null,
        order: order[0],
      };
    }),
});
