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
  orderStatusHistory,
  deliveryTracking,
} from '../../../db/schema';
import { eq, and, desc, gte, lte, ilike, or, sql } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import { parseProductsCSV, type ParsedProduct } from '../../csv-parser.server';
import { extractPublicIdFromUrl, deleteMultipleImages } from '../../cloudinary.server';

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

  // Get all products with filtering
  getAllProducts: procedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(10),
        search: z.string().optional(),
        category: z.string().optional(),
        brand: z.string().optional(),
        promotion: z.enum(['featured', 'onSale', 'newArrival', 'outOfStock']).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const filters = [];

      // Search filter
      if (input.search) {
        const searchTerm = `%${input.search}%`;
        filters.push(ilike(products.name, searchTerm));
      }

      // Category filter
      if (input.category) {
        filters.push(eq(products.category, input.category));
      }

      // Brand filter
      if (input.brand) {
        filters.push(eq(products.brand, input.brand));
      }

      // Promotion filters
      if (input.promotion === 'featured') {
        filters.push(eq(products.isFeatured, true));
      } else if (input.promotion === 'onSale') {
        filters.push(eq(products.isOnSale, true));
      } else if (input.promotion === 'newArrival') {
        filters.push(eq(products.isNewArrival, true));
      } else if (input.promotion === 'outOfStock') {
        filters.push(sql`${products.inventory} <= 0`);
      }

      const whereClause = filters.length > 0 ? and(...filters) : undefined;

      // Get total count
      const countResult = await ctx.db.select().from(products).where(whereClause);
      const total = countResult.length;

      // Apply pagination
      const offset = (input.page - 1) * input.limit;
      const productList = await ctx.db
        .select()
        .from(products)
        .where(whereClause)
        .orderBy(desc(products.createdAt))
        .limit(input.limit)
        .offset(offset);

      return {
        products: productList.map((p) => ({
          ...p,
          price: parseFloat(p.price.toString()),
          salePrice: p.salePrice ? parseFloat(p.salePrice.toString()) : null,
        })),
        total,
        page: input.page,
        limit: input.limit,
        totalPages: Math.ceil(total / input.limit),
      };
    }),

  // Get single product
  getProduct: procedure
    .input(z.object({ productId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const product = await ctx.db
        .select()
        .from(products)
        .where(eq(products.id, input.productId))
        .limit(1);

      if (product.length === 0) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Product not found' });
      }

      return {
        ...product[0],
        price: parseFloat(product[0].price.toString()),
        salePrice: product[0].salePrice ? parseFloat(product[0].salePrice.toString()) : null,
      };
    }),

  // Delete product
  deleteProduct: procedure
    .input(z.object({ productId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      // Get product to find images
      const product = await ctx.db
        .select()
        .from(products)
        .where(eq(products.id, input.productId))
        .limit(1);

      if (product.length === 0) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Product not found' });
      }

      // Delete images from Cloudinary
      const imagesToDelete = [];
      if (product[0].thumbnailUrl) {
        const publicId = extractPublicIdFromUrl(product[0].thumbnailUrl);
        if (publicId) imagesToDelete.push(publicId);
      }
      if (product[0].imageUrls && Array.isArray(product[0].imageUrls)) {
        product[0].imageUrls.forEach((url: string) => {
          const publicId = extractPublicIdFromUrl(url);
          if (publicId) imagesToDelete.push(publicId);
        });
      }

      if (imagesToDelete.length > 0) {
        try {
          await deleteMultipleImages(imagesToDelete);
        } catch (error) {
          console.error('Error deleting images:', error);
          // Continue with deletion even if image deletion fails
        }
      }

      // Delete product
      await ctx.db.delete(products).where(eq(products.id, input.productId));

      // Log activity
      await ctx.db.insert(activityLogs).values({
        userId: ctx.user?.id,
        action: 'product_deleted',
        entityType: 'product',
        entityId: input.productId,
        metadata: { productName: product[0].name },
      });

      return { success: true };
    }),

  // Bulk import products
  bulkImportProducts: procedure
    .input(
      z.object({
        csvData: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      // Parse CSV
      const parseResult = await parseProductsCSV(Buffer.from(input.csvData));

      if (parseResult.errorCount > 0) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `CSV has ${parseResult.errorCount} errors. Please fix and try again.`,
        });
      }

      const insertedIds: string[] = [];

      // Insert all products
      for (const productData of parseResult.products) {
        const inserted = await ctx.db
          .insert(products)
          .values({
            name: productData.name,
            price: productData.price.toString(),
            salePrice: productData.salePrice?.toString(),
            category: productData.category,
            brand: productData.brand,
            inventory: productData.inventory,
            thumbnailUrl: productData.thumbnailUrl,
            description: productData.description,
            isFeatured: productData.isFeatured,
            isOnSale: productData.isOnSale,
            isNewArrival: productData.isNewArrival,
          })
          .returning({ id: products.id });

        if (inserted.length > 0) {
          insertedIds.push(inserted[0].id);
        }
      }

      // Log activity
      await ctx.db.insert(activityLogs).values({
        userId: ctx.user?.id,
        action: 'product_bulk_imported',
        entityType: 'product',
        metadata: { count: insertedIds.length },
      });

      return {
        success: true,
        importedCount: insertedIds.length,
        parseResult,
      };
    }),

  // Update product images
  updateProductImages: procedure
    .input(
      z.object({
        productId: z.string().uuid(),
        imageUrls: z.array(z.string()),
        thumbnailUrl: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      // Get product
      const product = await ctx.db
        .select()
        .from(products)
        .where(eq(products.id, input.productId))
        .limit(1);

      if (product.length === 0) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Product not found' });
      }

      // Update product
      await ctx.db
        .update(products)
        .set({
          imageUrls: input.imageUrls,
          thumbnailUrl: input.thumbnailUrl,
          updatedAt: new Date(),
        })
        .where(eq(products.id, input.productId));

      // Log activity
      await ctx.db.insert(activityLogs).values({
        userId: ctx.user?.id,
        action: 'product_updated',
        entityType: 'product',
        entityId: input.productId,
        metadata: { field: 'images', imageCount: input.imageUrls.length },
      });

      return { success: true };
    }),

  // Set product promotions
  setProductPromotions: procedure
    .input(
      z.object({
        productId: z.string().uuid(),
        isFeatured: z.boolean().optional(),
        isOnSale: z.boolean().optional(),
        salePrice: z.number().optional(),
        isNewArrival: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      // Get product
      const product = await ctx.db
        .select()
        .from(products)
        .where(eq(products.id, input.productId))
        .limit(1);

      if (product.length === 0) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Product not found' });
      }

      const updateData: any = {
        updatedAt: new Date(),
      };

      if (input.isFeatured !== undefined) {
        updateData.isFeatured = input.isFeatured;
      }
      if (input.isOnSale !== undefined) {
        updateData.isOnSale = input.isOnSale;
      }
      if (input.salePrice !== undefined && input.isOnSale) {
        updateData.salePrice = input.salePrice.toString();
      }
      if (input.isNewArrival !== undefined) {
        updateData.isNewArrival = input.isNewArrival;
      }

      // Update product
      await ctx.db.update(products).set(updateData).where(eq(products.id, input.productId));

      // Log activity
      await ctx.db.insert(activityLogs).values({
        userId: ctx.user?.id,
        action: 'product_updated',
        entityType: 'product',
        entityId: input.productId,
        metadata: {
          field: 'promotions',
          changes: {
            isFeatured: input.isFeatured,
            isOnSale: input.isOnSale,
            isNewArrival: input.isNewArrival,
          },
        },
      });

      return { success: true };
    }),

  // Bulk update promotions
  bulkUpdatePromotions: procedure
    .input(
      z.object({
        productIds: z.array(z.string().uuid()),
        isFeatured: z.boolean().optional(),
        isOnSale: z.boolean().optional(),
        isNewArrival: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const updateData: any = {
        updatedAt: new Date(),
      };

      if (input.isFeatured !== undefined) {
        updateData.isFeatured = input.isFeatured;
      }
      if (input.isOnSale !== undefined) {
        updateData.isOnSale = input.isOnSale;
      }
      if (input.isNewArrival !== undefined) {
        updateData.isNewArrival = input.isNewArrival;
      }

      // Update all products
      for (const productId of input.productIds) {
        await ctx.db.update(products).set(updateData).where(eq(products.id, productId));
      }

      // Log activity
      await ctx.db.insert(activityLogs).values({
        userId: ctx.user?.id,
        action: 'product_bulk_updated',
        entityType: 'product',
        metadata: {
          field: 'promotions',
          productCount: input.productIds.length,
          changes: {
            isFeatured: input.isFeatured,
            isOnSale: input.isOnSale,
            isNewArrival: input.isNewArrival,
          },
        },
      });

      return { success: true, updatedCount: input.productIds.length };
    }),

  // Get order details with items, shipment, delivery tracking
  getOrderDetails: procedure
    .input(z.object({ orderId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const orderData = await ctx.db
        .select({
          order: orders,
          user: users,
          shipment: shipments,
          delivery: deliveryTracking,
        })
        .from(orders)
        .innerJoin(users, eq(orders.userId, users.id))
        .leftJoin(shipments, eq(orders.id, shipments.orderId))
        .leftJoin(deliveryTracking, eq(orders.id, deliveryTracking.orderId))
        .where(eq(orders.id, input.orderId))
        .limit(1);

      if (orderData.length === 0) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Order not found' });
      }

      const { order, user, shipment, delivery } = orderData[0];

      // Get order items
      const items = await ctx.db
        .select({
          item: orderItems,
          product: products,
        })
        .from(orderItems)
        .leftJoin(products, eq(orderItems.productId, products.id))
        .where(eq(orderItems.orderId, order.id));

      // Get status history
      const history = await ctx.db
        .select()
        .from(orderStatusHistory)
        .where(eq(orderStatusHistory.orderId, order.id))
        .orderBy(desc(orderStatusHistory.createdAt));

      // Get addresses
      const shippingAddr = order.shippingAddressId
        ? await ctx.db.select().from(addresses).where(eq(addresses.id, order.shippingAddressId)).limit(1)
        : null;

      const billingAddr = order.billingAddressId
        ? await ctx.db.select().from(addresses).where(eq(addresses.id, order.billingAddressId)).limit(1)
        : null;

      return {
        order,
        user: {
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
        },
        items: items.map((i) => ({
          id: i.item.id,
          productId: i.item.productId,
          productName: i.product?.name || 'Product',
          productThumbnail: i.product?.thumbnailUrl,
          quantity: i.item.quantity,
          unitPrice: i.item.unitPrice.toString(),
          total: i.item.total.toString(),
        })),
        shipment,
        delivery,
        shippingAddress: shippingAddr?.[0] || null,
        billingAddress: billingAddr?.[0] || null,
        statusHistory: history,
      };
    }),

  // Get all shipments with filters
  getAllShipments: procedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(15),
        carrier: z.string().optional(),
        status: z.string().optional(),
        search: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const filters = [];

      if (input.carrier) {
        filters.push(eq(shipments.carrier, input.carrier));
      }

      if (input.status) {
        filters.push(eq(shipments.status, input.status));
      }

      const whereClause = filters.length > 0 ? and(...filters) : undefined;

      // Get total count
      const countResult = await ctx.db
        .select()
        .from(shipments)
        .where(whereClause);
      const total = countResult.length;

      // Get paginated results with order and user data
      const offset = (input.page - 1) * input.limit;
      const shipmentData = await ctx.db
        .select({
          shipment: shipments,
          order: orders,
          user: users,
        })
        .from(shipments)
        .innerJoin(orders, eq(shipments.orderId, orders.id))
        .innerJoin(users, eq(orders.userId, users.id))
        .where(whereClause)
        .orderBy(desc(shipments.createdAt))
        .limit(input.limit)
        .offset(offset);

      // Apply search filter in memory if provided
      let filtered = shipmentData;
      if (input.search) {
        const searchTerm = input.search.toLowerCase();
        filtered = shipmentData.filter((s) => {
          const firstName = s.user.firstName?.toLowerCase() || '';
          const lastName = s.user.lastName?.toLowerCase() || '';
          const trackingNum = s.shipment.trackingNumber?.toLowerCase() || '';
          const orderId = s.order.id.toLowerCase();

          return (
            firstName.includes(searchTerm) ||
            lastName.includes(searchTerm) ||
            trackingNum.includes(searchTerm) ||
            orderId.includes(searchTerm)
          );
        });
      }

      return {
        shipments: filtered.map((s) => ({
          id: s.shipment.id,
          orderId: s.order.id,
          orderIdShort: s.order.id.slice(0, 8).toUpperCase(),
          carrier: s.shipment.carrier,
          trackingNumber: s.shipment.trackingNumber,
          trackingUrl: s.shipment.trackingUrl,
          status: s.shipment.status,
          customerName: `${s.user.firstName || ''} ${s.user.lastName || ''}`.trim(),
          shippedAt: s.shipment.shippedAt,
          deliveredAt: s.shipment.deliveredAt,
          lastTrackingEvent: s.shipment.lastTrackingEvent,
        })),
        total: filtered.length,
        page: input.page,
        limit: input.limit,
        totalPages: Math.ceil(filtered.length / input.limit),
      };
    }),

  // Get all local deliveries with filters
  getAllDeliveries: procedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(15),
        status: z.string().optional(),
        search: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const filters = [];

      if (input.status) {
        filters.push(eq(deliveryTracking.status, input.status));
      }

      const whereClause = filters.length > 0 ? and(...filters) : undefined;

      // Get total count
      const countResult = await ctx.db
        .select()
        .from(deliveryTracking)
        .where(whereClause);
      const total = countResult.length;

      // Get paginated results with order and user data
      const offset = (input.page - 1) * input.limit;
      const deliveryData = await ctx.db
        .select({
          delivery: deliveryTracking,
          order: orders,
          user: users,
        })
        .from(deliveryTracking)
        .innerJoin(orders, eq(deliveryTracking.orderId, orders.id))
        .innerJoin(users, eq(orders.userId, users.id))
        .where(whereClause)
        .orderBy(desc(deliveryTracking.createdAt))
        .limit(input.limit)
        .offset(offset);

      // Apply search filter in memory if provided
      let filtered = deliveryData;
      if (input.search) {
        const searchTerm = input.search.toLowerCase();
        filtered = deliveryData.filter((d) => {
          const firstName = d.user.firstName?.toLowerCase() || '';
          const lastName = d.user.lastName?.toLowerCase() || '';
          const driverName = d.delivery.driverName?.toLowerCase() || '';
          const orderId = d.order.id.toLowerCase();

          return (
            firstName.includes(searchTerm) ||
            lastName.includes(searchTerm) ||
            driverName.includes(searchTerm) ||
            orderId.includes(searchTerm)
          );
        });
      }

      return {
        deliveries: filtered.map((d) => ({
          id: d.delivery.id,
          orderId: d.order.id,
          orderIdShort: d.order.id.slice(0, 8).toUpperCase(),
          driverName: d.delivery.driverName,
          driverPhone: d.delivery.driverPhone,
          vehicleDescription: d.delivery.vehicleDescription,
          currentLat: d.delivery.currentLat,
          currentLng: d.delivery.currentLng,
          estimatedArrival: d.delivery.estimatedArrival,
          status: d.delivery.status,
          customerName: `${d.user.firstName || ''} ${d.user.lastName || ''}`.trim(),
          lastUpdated: d.delivery.lastUpdated,
        })),
        total: filtered.length,
        page: input.page,
        limit: input.limit,
        totalPages: Math.ceil(filtered.length / input.limit),
      };
    }),

  // Update shipment tracking information
  updateShipment: procedure
    .input(
      z.object({
        shipmentId: z.string().uuid(),
        carrier: z.string().optional(),
        trackingNumber: z.string().optional(),
        trackingUrl: z.string().optional(),
        status: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const updateData: any = {
        updatedAt: new Date(),
      };

      if (input.carrier) updateData.carrier = input.carrier;
      if (input.trackingNumber) updateData.trackingNumber = input.trackingNumber;
      if (input.trackingUrl) updateData.trackingUrl = input.trackingUrl;
      if (input.status) updateData.status = input.status;

      await ctx.db
        .update(shipments)
        .set(updateData)
        .where(eq(shipments.id, input.shipmentId));

      return { success: true };
    }),

  // Update delivery tracking information
  updateDeliveryTracking: procedure
    .input(
      z.object({
        deliveryId: z.string().uuid(),
        driverName: z.string().optional(),
        driverPhone: z.string().optional(),
        vehicleDescription: z.string().optional(),
        currentLat: z.number().optional(),
        currentLng: z.number().optional(),
        estimatedArrival: z.date().optional(),
        status: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const updateData: any = {
        updatedAt: new Date(),
        lastUpdated: new Date(),
      };

      if (input.driverName !== undefined) updateData.driverName = input.driverName;
      if (input.driverPhone !== undefined) updateData.driverPhone = input.driverPhone;
      if (input.vehicleDescription !== undefined) updateData.vehicleDescription = input.vehicleDescription;
      if (input.currentLat !== undefined) updateData.currentLat = input.currentLat;
      if (input.currentLng !== undefined) updateData.currentLng = input.currentLng;
      if (input.estimatedArrival !== undefined) updateData.estimatedArrival = input.estimatedArrival;
      if (input.status !== undefined) updateData.status = input.status;

      await ctx.db
        .update(deliveryTracking)
        .set(updateData)
        .where(eq(deliveryTracking.id, input.deliveryId));

      return { success: true };
    }),

  // Export orders to CSV format
  exportOrdersCSV: procedure
    .input(
      z.object({
        startDate: z.date().optional(),
        endDate: z.date().optional(),
        status: z.array(z.string()).optional(),
        fulfillmentType: z.array(z.string()).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const filters = [];

      if (input.startDate) {
        filters.push(gte(orders.createdAt, input.startDate));
      }
      if (input.endDate) {
        filters.push(lte(orders.createdAt, input.endDate));
      }
      if (input.status && input.status.length > 0) {
        filters.push(sql`${orders.status} = ANY(${input.status})`);
      }
      if (input.fulfillmentType && input.fulfillmentType.length > 0) {
        filters.push(sql`${orders.fulfillmentType} = ANY(${input.fulfillmentType})`);
      }

      const whereClause = filters.length > 0 ? and(...filters) : undefined;

      const orderData = await ctx.db
        .select({
          order: orders,
          user: users,
          shipment: shipments,
        })
        .from(orders)
        .innerJoin(users, eq(orders.userId, users.id))
        .leftJoin(shipments, eq(orders.id, shipments.orderId))
        .where(whereClause)
        .orderBy(desc(orders.createdAt));

      // Get item counts for each order
      const itemCounts = await Promise.all(
        orderData.map(async (o) => {
          const items = await ctx.db
            .select()
            .from(orderItems)
            .where(eq(orderItems.orderId, o.order.id));
          return { orderId: o.order.id, count: items.length };
        })
      );

      const csvData = orderData.map((o) => {
        const itemCount = itemCounts.find((ic) => ic.orderId === o.order.id)?.count || 0;
        return {
          orderId: o.order.id,
          customerName: `${o.user.firstName || ''} ${o.user.lastName || ''}`.trim(),
          email: o.user.email,
          date: new Date(o.order.createdAt).toISOString().split('T')[0],
          status: o.order.status,
          fulfillmentType: o.order.fulfillmentType,
          subtotal: o.order.subtotal.toString(),
          tax: o.order.tax.toString(),
          shippingCost: (o.order.shippingCost || '0').toString(),
          total: o.order.total.toString(),
          paymentMethod: o.order.paymentMethod || '',
          trackingNumber: o.shipment?.trackingNumber || '',
          itemsCount: itemCount.toString(),
        };
      });

      return { csvData, count: csvData.length };
    }),

  // Story 1: Get activity dashboard with aggregated stats
  getActivityDashboard: procedure
    .query(async ({ ctx }) => {
      ensureAdmin(ctx);

      const allActivities = await ctx.db.select().from(activityLogs);

      // Count by action type
      const actionCounts: Record<string, number> = {};
      allActivities.forEach((a) => {
        actionCounts[a.action] = (actionCounts[a.action] || 0) + 1;
      });

      // Count unique users
      const uniqueUsers = new Set(allActivities.map((a) => a.userId).filter(Boolean)).size;

      // Last 7 days trend
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const recentActivities = allActivities.filter(
        (a) => new Date(a.createdAt).getTime() >= sevenDaysAgo.getTime()
      );

      // Top entities accessed
      const entityCounts: Record<string, number> = {};
      recentActivities.forEach((a) => {
        const key = `${a.entityType}-${a.entityId}`;
        entityCounts[key] = (entityCounts[key] || 0) + 1;
      });

      return {
        totalActions: allActivities.length,
        uniqueUsers,
        actionBreakdown: actionCounts,
        last7DaysCount: recentActivities.length,
      };
    }),

  // Story 2: Track user actions with detailed filtering
  getFilteredActivityHistory: procedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(20),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
        action: z.string().optional(),
        userId: z.string().uuid().optional(),
        entityType: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const filters = [];

      if (input.startDate) {
        filters.push(gte(activityLogs.createdAt, input.startDate));
      }
      if (input.endDate) {
        filters.push(lte(activityLogs.createdAt, input.endDate));
      }
      if (input.action) {
        filters.push(eq(activityLogs.action, input.action));
      }
      if (input.userId) {
        filters.push(eq(activityLogs.userId, input.userId));
      }
      if (input.entityType) {
        filters.push(eq(activityLogs.entityType, input.entityType));
      }

      const whereClause = filters.length > 0 ? and(...filters) : undefined;

      // Get total count
      const countResult = await ctx.db
        .select()
        .from(activityLogs)
        .where(whereClause);
      const total = countResult.length;

      // Get paginated results
      const offset = (input.page - 1) * input.limit;
      const activities = await ctx.db
        .select({
          activity: activityLogs,
          user: users,
        })
        .from(activityLogs)
        .leftJoin(users, eq(activityLogs.userId, users.id))
        .where(whereClause)
        .orderBy(desc(activityLogs.createdAt))
        .limit(input.limit)
        .offset(offset);

      return {
        activities: activities.map((a) => ({
          id: a.activity.id,
          action: a.activity.action,
          entityType: a.activity.entityType,
          entityId: a.activity.entityId,
          metadata: a.activity.metadata,
          timestamp: a.activity.createdAt,
          userName: a.user
            ? `${a.user.firstName || ''} ${a.user.lastName || ''}`.trim() ||
              a.user.email
            : 'System',
          userEmail: a.user?.email,
          ipAddress: a.activity.ipAddress,
        })),
        total,
        page: input.page,
        limit: input.limit,
        totalPages: Math.ceil(total / input.limit),
      };
    }),

  // Story 3: Get sales analytics data
  getSalesAnalytics: procedure
    .input(
      z.object({
        startDate: z.date().optional(),
        endDate: z.date().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const filters = [];
      if (input.startDate) {
        filters.push(gte(orders.createdAt, input.startDate));
      }
      if (input.endDate) {
        filters.push(lte(orders.createdAt, input.endDate));
      }

      const whereClause = filters.length > 0 ? and(...filters) : undefined;
      const orderList = await ctx.db.select().from(orders).where(whereClause);

      // Revenue by period (daily)
      const revenueByDate: Record<string, number> = {};
      orderList.forEach((o) => {
        const date = new Date(o.createdAt);
        const dateStr = date.toISOString().split('T')[0];
        if (!revenueByDate[dateStr]) {
          revenueByDate[dateStr] = 0;
        }
        revenueByDate[dateStr] += parseFloat(o.total.toString());
      });

      // Top products by revenue
      const itemData = await ctx.db
        .select({
          product: products,
          item: orderItems,
        })
        .from(orderItems)
        .leftJoin(products, eq(orderItems.productId, products.id))
        .where(
          products.id
            ? undefined
            : undefined
        );

      const productRevenue: Record<string, { name: string; revenue: number; count: number }> = {};
      itemData.forEach((d) => {
        if (d.product) {
          if (!productRevenue[d.product.id]) {
            productRevenue[d.product.id] = {
              name: d.product.name,
              revenue: 0,
              count: 0,
            };
          }
          productRevenue[d.product.id].revenue += parseFloat(d.item.total.toString());
          productRevenue[d.product.id].count++;
        }
      });

      const topProducts = Object.entries(productRevenue)
        .sort((a, b) => b[1].revenue - a[1].revenue)
        .slice(0, 10)
        .map(([_, data]) => data);

      // Payment method breakdown
      const paymentBreakdown: Record<string, number> = {};
      orderList.forEach((o) => {
        const method = o.paymentMethod || 'unknown';
        paymentBreakdown[method] = (paymentBreakdown[method] || 0) + 1;
      });

      // Fulfillment type breakdown
      const fulfillmentBreakdown: Record<string, number> = {};
      orderList.forEach((o) => {
        fulfillmentBreakdown[o.fulfillmentType] = (fulfillmentBreakdown[o.fulfillmentType] || 0) + 1;
      });

      const totalRevenue = orderList.reduce((sum, o) => sum + parseFloat(o.total.toString()), 0);

      return {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        totalOrders: orderList.length,
        averageOrderValue:
          orderList.length > 0 ? Math.round((totalRevenue / orderList.length) * 100) / 100 : 0,
        revenueByDate,
        topProducts,
        paymentBreakdown,
        fulfillmentBreakdown,
      };
    }),

  // Story 4: Monitor product performance
  getProductPerformance: procedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(20),
        sortBy: z.enum(['views', 'sales', 'revenue', 'conversion']).default('revenue'),
        sortOrder: z.enum(['asc', 'desc']).default('desc'),
      })
    )
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      // Get all products
      const productList = await ctx.db.select().from(products);

      // Get view counts
      const productViews = await ctx.db
        .select({
          productId: sql`${activityLogs.entityId}`,
          count: sql`COUNT(*) as count`,
        })
        .from(activityLogs)
        .where(eq(activityLogs.action, 'product_viewed'))
        .groupBy(activityLogs.entityId);

      const viewCountMap = Object.fromEntries(
        productViews.map((pv: any) => [pv.productId, parseInt(pv.count)])
      );

      // Get sales data per product
      const salesData = await ctx.db
        .select({
          productId: orderItems.productId,
          totalSales: sql`COUNT(*)`,
          totalRevenue: sql`SUM(${orderItems.total})`,
        })
        .from(orderItems)
        .groupBy(orderItems.productId);

      const salesMap = Object.fromEntries(
        salesData.map((s: any) => [
          s.productId,
          { count: parseInt(s.totalSales), revenue: parseFloat(s.totalRevenue) },
        ])
      );

      // Calculate performance metrics
      const performanceData = productList.map((p) => {
        const views = viewCountMap[p.id] || 0;
        const sales = salesMap[p.id];
        const salesCount = sales?.count || 0;
        const revenue = sales?.revenue || 0;
        const conversionRate = views > 0 ? ((salesCount / views) * 100).toFixed(2) : '0';

        return {
          id: p.id,
          name: p.name,
          views,
          sales: salesCount,
          revenue: Math.round(parseFloat(revenue as string) * 100) / 100,
          conversionRate: parseFloat(conversionRate),
          price: parseFloat(p.price.toString()),
          inventory: p.inventory,
          thumbnailUrl: p.thumbnailUrl,
        };
      });

      // Sort data
      performanceData.sort((a, b) => {
        let comparison = 0;
        switch (input.sortBy) {
          case 'views':
            comparison = a.views - b.views;
            break;
          case 'sales':
            comparison = a.sales - b.sales;
            break;
          case 'revenue':
            comparison = a.revenue - b.revenue;
            break;
          case 'conversion':
            comparison = a.conversionRate - b.conversionRate;
            break;
        }
        return input.sortOrder === 'desc' ? -comparison : comparison;
      });

      // Paginate
      const offset = (input.page - 1) * input.limit;
      const paginatedData = performanceData.slice(offset, offset + input.limit);

      return {
        products: paginatedData,
        total: performanceData.length,
        page: input.page,
        limit: input.limit,
        totalPages: Math.ceil(performanceData.length / input.limit),
      };
    }),

  // Story 6: Generate activity reports (CSV data preparation)
  generateActivityReport: procedure
    .input(
      z.object({
        startDate: z.date().optional(),
        endDate: z.date().optional(),
        reportType: z.enum(['activity', 'sales', 'products']).default('activity'),
      })
    )
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const filters = [];
      if (input.startDate) {
        filters.push(gte(activityLogs.createdAt, input.startDate));
      }
      if (input.endDate) {
        filters.push(lte(activityLogs.createdAt, input.endDate));
      }

      const whereClause = filters.length > 0 ? and(...filters) : undefined;

      if (input.reportType === 'activity') {
        const activities = await ctx.db
          .select({
            activity: activityLogs,
            user: users,
          })
          .from(activityLogs)
          .leftJoin(users, eq(activityLogs.userId, users.id))
          .where(whereClause)
          .orderBy(desc(activityLogs.createdAt));

        const csvData = activities.map((a) => ({
          timestamp: new Date(a.activity.createdAt).toISOString(),
          action: a.activity.action,
          entityType: a.activity.entityType,
          entityId: a.activity.entityId,
          userName: a.user
            ? `${a.user.firstName || ''} ${a.user.lastName || ''}`.trim() ||
              a.user.email
            : 'System',
          userEmail: a.user?.email || '',
          metadata: JSON.stringify(a.activity.metadata || {}),
        }));

        return { csvData, reportType: 'activity' };
      } else if (input.reportType === 'sales') {
        const salesFilters = [];
        if (input.startDate) {
          salesFilters.push(gte(orders.createdAt, input.startDate));
        }
        if (input.endDate) {
          salesFilters.push(lte(orders.createdAt, input.endDate));
        }

        const salesWhereClause = salesFilters.length > 0 ? and(...salesFilters) : undefined;
        const orderData = await ctx.db
          .select({
            order: orders,
            user: users,
          })
          .from(orders)
          .innerJoin(users, eq(orders.userId, users.id))
          .where(salesWhereClause)
          .orderBy(desc(orders.createdAt));

        const csvData = orderData.map((o) => ({
          orderId: o.order.id,
          date: new Date(o.order.createdAt).toISOString().split('T')[0],
          customerName: `${o.user.firstName || ''} ${o.user.lastName || ''}`.trim(),
          email: o.user.email,
          status: o.order.status,
          fulfillmentType: o.order.fulfillmentType,
          paymentMethod: o.order.paymentMethod || '',
          subtotal: parseFloat(o.order.subtotal.toString()).toFixed(2),
          tax: parseFloat(o.order.tax.toString()).toFixed(2),
          shippingCost: parseFloat((o.order.shippingCost || '0').toString()).toFixed(2),
          total: parseFloat(o.order.total.toString()).toFixed(2),
        }));

        return { csvData, reportType: 'sales' };
      } else {
        // products report
        const allProducts = await ctx.db.select().from(products);

        // Get view and sales counts
        const productViews = await ctx.db
          .select({
            productId: sql`${activityLogs.entityId}`,
            count: sql`COUNT(*) as count`,
          })
          .from(activityLogs)
          .where(eq(activityLogs.action, 'product_viewed'))
          .groupBy(activityLogs.entityId);

        const viewCountMap = Object.fromEntries(
          productViews.map((pv: any) => [pv.productId, parseInt(pv.count)])
        );

        const salesData = await ctx.db
          .select({
            productId: orderItems.productId,
            totalSales: sql`COUNT(*)`,
            totalRevenue: sql`SUM(${orderItems.total})`,
          })
          .from(orderItems)
          .groupBy(orderItems.productId);

        const salesMap = Object.fromEntries(
          salesData.map((s: any) => [
            s.productId,
            { count: parseInt(s.totalSales), revenue: parseFloat(s.totalRevenue) },
          ])
        );

        const csvData = allProducts.map((p) => {
          const views = viewCountMap[p.id] || 0;
          const sales = salesMap[p.id];
          const salesCount = sales?.count || 0;
          const revenue = sales?.revenue || 0;
          const conversionRate = views > 0 ? ((salesCount / views) * 100).toFixed(2) : '0';

          return {
            productId: p.id,
            name: p.name,
            category: p.category,
            brand: p.brand,
            price: parseFloat(p.price.toString()).toFixed(2),
            inventory: p.inventory.toString(),
            views: views.toString(),
            sales: salesCount.toString(),
            revenue: parseFloat(revenue as string).toFixed(2),
            conversionRate: conversionRate,
          };
        });

        return { csvData, reportType: 'products' };
      }
    }),
});
