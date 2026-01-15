import { z } from 'zod';
import { router, procedure } from '../trpc';
import {
  deliveryPartners,
  partnerDeliveryAssignments,
  partnerEarnings,
  orders,
  addresses,
  users,
} from '../../../db/schema';
import { eq, and, desc, gte, lte, isNull } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

function ensureDeliveryPartner(ctx: any) {
  if (!ctx.user?.id) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Must be logged in' });
  }
  if (ctx.user.role !== 'delivery_partner') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Delivery partner access required' });
  }
  return ctx.user.id;
}

const getDeliveryHistorySchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(10),
  status: z.string().optional(),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
});

const getEarningsSummarySchema = z.object({
  period: z.enum(['daily', 'weekly', 'monthly']).default('daily'),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
});

const updateDeliveryStatusSchema = z.object({
  assignmentId: z.string().uuid(),
  status: z.enum(['pending', 'accepted', 'pickup', 'in_transit', 'delivered', 'cancelled']),
  notes: z.string().optional(),
});

export const deliveryPartnerRouter = router({
  // Get delivery metrics
  getMetrics: procedure.query(async ({ ctx }) => {
    const partnerId = ensureDeliveryPartner(ctx);

    // Get partner info
    const partnerResult = await ctx.db
      .select()
      .from(deliveryPartners)
      .where(eq(deliveryPartners.userId, partnerId))
      .limit(1);

    const partner = partnerResult[0];

    if (!partner) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Partner profile not found' });
    }

    // Get today's assignments
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayDeliveries = await ctx.db
      .select()
      .from(partnerDeliveryAssignments)
      .where(
        and(
          eq(partnerDeliveryAssignments.partnerId, partner.id),
          gte(partnerDeliveryAssignments.createdAt, today)
        )
      );

    const completedToday = todayDeliveries.filter(d => d.status === 'delivered').length;
    const activeNow = todayDeliveries.filter(d =>
      ['accepted', 'pickup', 'in_transit'].includes(d.status)
    ).length;

    // Get today's earnings
    const todayEarnings = await ctx.db
      .select()
      .from(partnerEarnings)
      .where(
        and(
          eq(partnerEarnings.partnerId, partner.id),
          gte(partnerEarnings.earnedDate, today)
        )
      );

    const todayTotal = todayEarnings.reduce(
      (sum, e) => sum + parseFloat(e.totalEarnings.toString()),
      0
    );

    return {
      totalDeliveries: partner.totalDeliveries,
      completedToday,
      activeNow,
      rating: parseFloat(partner.rating?.toString() || '5.00'),
      totalEarnings: parseFloat(partner.totalEarnings.toString()),
      todayEarnings: todayTotal,
    };
  }),

  // Get delivery history with pagination
  getDeliveryHistory: procedure
    .input(getDeliveryHistorySchema)
    .query(async ({ ctx, input }) => {
      const partnerId = ensureDeliveryPartner(ctx);

      const partnerResult = await ctx.db
        .select()
        .from(deliveryPartners)
        .where(eq(deliveryPartners.userId, partnerId))
        .limit(1);

      const partner = partnerResult[0];
      if (!partner) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Partner profile not found' });
      }

      const filters = [eq(partnerDeliveryAssignments.partnerId, partner.id)];

      if (input.status) {
        filters.push(eq(partnerDeliveryAssignments.status, input.status));
      }

      if (input.startDate) {
        filters.push(gte(partnerDeliveryAssignments.createdAt, input.startDate));
      }

      if (input.endDate) {
        filters.push(lte(partnerDeliveryAssignments.createdAt, input.endDate));
      }

      const whereClause = and(...filters);

      // Get total count
      const countResult = await ctx.db
        .select()
        .from(partnerDeliveryAssignments)
        .where(whereClause);

      const total = countResult.length;
      const offset = (input.page - 1) * input.limit;

      // Get paginated results
      const assignments = await ctx.db
        .select({
          assignment: partnerDeliveryAssignments,
          order: orders,
        })
        .from(partnerDeliveryAssignments)
        .leftJoin(orders, eq(partnerDeliveryAssignments.orderId, orders.id))
        .where(whereClause)
        .orderBy(desc(partnerDeliveryAssignments.createdAt))
        .limit(input.limit)
        .offset(offset);

      return {
        data: assignments.map(a => ({
          id: a.assignment.id,
          orderId: a.assignment.orderId,
          status: a.assignment.status,
          pickupAddress: a.assignment.pickupAddress,
          dropoffAddress: a.assignment.dropoffAddress,
          estimatedEarnings: parseFloat(a.assignment.estimatedEarnings?.toString() || '0'),
          actualEarnings: a.assignment.actualEarnings ? parseFloat(a.assignment.actualEarnings.toString()) : null,
          tip: parseFloat(a.assignment.tip?.toString() || '0'),
          bonus: parseFloat(a.assignment.bonus?.toString() || '0'),
          deliveredAt: a.assignment.deliveredAt,
          createdAt: a.assignment.createdAt,
        })),
        total,
        page: input.page,
        pageSize: input.limit,
        totalPages: Math.ceil(total / input.limit),
      };
    }),

  // Get earnings summary with period filtering
  getEarningsSummary: procedure
    .input(getEarningsSummarySchema)
    .query(async ({ ctx, input }) => {
      const partnerId = ensureDeliveryPartner(ctx);

      const partnerResult = await ctx.db
        .select()
        .from(deliveryPartners)
        .where(eq(deliveryPartners.userId, partnerId))
        .limit(1);

      const partner = partnerResult[0];
      if (!partner) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Partner profile not found' });
      }

      const filters = [eq(partnerEarnings.partnerId, partner.id)];

      if (input.startDate) {
        filters.push(gte(partnerEarnings.earnedDate, input.startDate));
      }

      if (input.endDate) {
        filters.push(lte(partnerEarnings.earnedDate, input.endDate));
      }

      const earnings = await ctx.db
        .select()
        .from(partnerEarnings)
        .where(and(...filters))
        .orderBy(desc(partnerEarnings.earnedDate));

      const totalBase = earnings.reduce(
        (sum, e) => sum + parseFloat(e.baseEarnings.toString()),
        0
      );
      const totalTips = earnings.reduce(
        (sum, e) => sum + parseFloat(e.tip.toString()),
        0
      );
      const totalBonuses = earnings.reduce(
        (sum, e) => sum + parseFloat(e.bonus.toString()),
        0
      );
      const grandTotal = totalBase + totalTips + totalBonuses;

      // Group by date for chart
      const byDate: Record<string, number> = {};
      earnings.forEach(e => {
        const dateStr = e.earnedDate.toISOString().split('T')[0];
        byDate[dateStr] = (byDate[dateStr] || 0) + parseFloat(e.totalEarnings.toString());
      });

      const chartData = Object.entries(byDate).map(([date, amount]) => ({
        date,
        amount,
      }));

      return {
        period: input.period,
        totalEarnings: grandTotal,
        baseEarnings: totalBase,
        tips: totalTips,
        bonuses: totalBonuses,
        deliveryCount: earnings.length,
        averagePerDelivery: earnings.length > 0 ? grandTotal / earnings.length : 0,
        chartData,
        recentPayouts: earnings.slice(0, 10).map(e => ({
          id: e.id,
          date: e.earnedDate,
          amount: parseFloat(e.totalEarnings.toString()),
          status: e.status,
          base: parseFloat(e.baseEarnings.toString()),
          tip: parseFloat(e.tip.toString()),
          bonus: parseFloat(e.bonus.toString()),
        })),
      };
    }),

  // Get active deliveries
  getActiveDeliveries: procedure.query(async ({ ctx }) => {
    const partnerId = ensureDeliveryPartner(ctx);

    const partnerResult = await ctx.db
      .select()
      .from(deliveryPartners)
      .where(eq(deliveryPartners.userId, partnerId))
      .limit(1);

    const partner = partnerResult[0];
    if (!partner) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Partner profile not found' });
    }

    const activeStatuses = ['pending', 'accepted', 'pickup', 'in_transit'];

    const assignments = await ctx.db
      .select({
        assignment: partnerDeliveryAssignments,
        order: orders,
        shippingAddress: addresses,
      })
      .from(partnerDeliveryAssignments)
      .leftJoin(orders, eq(partnerDeliveryAssignments.orderId, orders.id))
      .leftJoin(addresses, eq(orders.shippingAddressId, addresses.id))
      .where(
        and(
          eq(partnerDeliveryAssignments.partnerId, partner.id),
          ...activeStatuses.map(status => eq(partnerDeliveryAssignments.status, status))
        )
      )
      .orderBy(desc(partnerDeliveryAssignments.createdAt));

    return assignments.map(a => ({
      id: a.assignment.id,
      orderId: a.assignment.orderId,
      status: a.assignment.status,
      pickupAddress: a.assignment.pickupAddress,
      dropoffAddress: a.assignment.dropoffAddress,
      pickupLat: a.assignment.pickupLat,
      pickupLng: a.assignment.pickupLng,
      dropoffLat: a.assignment.dropoffLat,
      dropoffLng: a.assignment.dropoffLng,
      estimatedDistance: a.assignment.estimatedDistance ? parseFloat(a.assignment.estimatedDistance.toString()) : 0,
      estimatedDuration: a.assignment.estimatedDuration,
      estimatedEarnings: parseFloat(a.assignment.estimatedEarnings?.toString() || '0'),
      tip: parseFloat(a.assignment.tip?.toString() || '0'),
      bonus: parseFloat(a.assignment.bonus?.toString() || '0'),
      notes: a.assignment.notes,
      createdAt: a.assignment.createdAt,
    }));
  }),

  // Update delivery status
  updateDeliveryStatus: procedure
    .input(updateDeliveryStatusSchema)
    .mutation(async ({ ctx, input }) => {
      const partnerId = ensureDeliveryPartner(ctx);

      const partnerResult = await ctx.db
        .select()
        .from(deliveryPartners)
        .where(eq(deliveryPartners.userId, partnerId))
        .limit(1);

      const partner = partnerResult[0];
      if (!partner) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Partner profile not found' });
      }

      // Verify assignment belongs to partner
      const assignmentResult = await ctx.db
        .select()
        .from(partnerDeliveryAssignments)
        .where(
          and(
            eq(partnerDeliveryAssignments.id, input.assignmentId),
            eq(partnerDeliveryAssignments.partnerId, partner.id)
          )
        )
        .limit(1);

      const assignment = assignmentResult[0];
      if (!assignment) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Assignment not found' });
      }

      const updateData: Record<string, any> = {
        status: input.status,
        updatedAt: new Date(),
      };

      // Set timestamps based on status
      if (input.status === 'accepted') {
        updateData.acceptedAt = new Date();
      } else if (input.status === 'pickup') {
        updateData.pickupAt = new Date();
      } else if (input.status === 'delivered') {
        updateData.deliveredAt = new Date();
      }

      if (input.notes) {
        updateData.notes = input.notes;
      }

      await ctx.db
        .update(partnerDeliveryAssignments)
        .set(updateData)
        .where(eq(partnerDeliveryAssignments.id, input.assignmentId));

      return { success: true, status: input.status };
    }),

  // Get single delivery route
  getDeliveryRoute: procedure
    .input(z.object({ assignmentId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const partnerId = ensureDeliveryPartner(ctx);

      const partnerResult = await ctx.db
        .select()
        .from(deliveryPartners)
        .where(eq(deliveryPartners.userId, partnerId))
        .limit(1);

      const partner = partnerResult[0];
      if (!partner) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Partner profile not found' });
      }

      const assignmentResult = await ctx.db
        .select({
          assignment: partnerDeliveryAssignments,
          order: orders,
        })
        .from(partnerDeliveryAssignments)
        .leftJoin(orders, eq(partnerDeliveryAssignments.orderId, orders.id))
        .where(
          and(
            eq(partnerDeliveryAssignments.id, input.assignmentId),
            eq(partnerDeliveryAssignments.partnerId, partner.id)
          )
        )
        .limit(1);

      const result = assignmentResult[0];
      if (!result) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Delivery not found' });
      }

      return {
        id: result.assignment.id,
        orderId: result.assignment.orderId,
        status: result.assignment.status,
        pickupLat: result.assignment.pickupLat,
        pickupLng: result.assignment.pickupLng,
        pickupAddress: result.assignment.pickupAddress,
        dropoffLat: result.assignment.dropoffLat,
        dropoffLng: result.assignment.dropoffLng,
        dropoffAddress: result.assignment.dropoffAddress,
        currentLat: result.assignment.pickupLat,
        currentLng: result.assignment.pickupLng,
        estimatedDistance: result.assignment.estimatedDistance ? parseFloat(result.assignment.estimatedDistance.toString()) : 0,
        estimatedDuration: result.assignment.estimatedDuration,
      };
    }),
});
