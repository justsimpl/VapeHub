import { z } from 'zod';
import { router, procedure } from '../trpc';
import {
  notifications,
  notificationPreferences,
} from '../../../db/schema';
import { eq, desc, and } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

function ensureAuth(ctx: any) {
  if (!ctx.user?.id) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Must be logged in' });
  }
  return ctx.user.id;
}

const getNotificationsSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(50).default(10),
  unreadOnly: z.boolean().default(false),
});

const markAsReadSchema = z.object({
  notificationId: z.string().uuid(),
});

const updatePreferencesSchema = z.object({
  orderPlacedEmail: z.boolean().optional(),
  orderConfirmedEmail: z.boolean().optional(),
  orderShippedEmail: z.boolean().optional(),
  deliveryEmail: z.boolean().optional(),
  orderPlacedSms: z.boolean().optional(),
  orderConfirmedSms: z.boolean().optional(),
  orderShippedSms: z.boolean().optional(),
  deliverySms: z.boolean().optional(),
  orderPlacedPush: z.boolean().optional(),
  orderConfirmedPush: z.boolean().optional(),
  orderShippedPush: z.boolean().optional(),
  deliveryPush: z.boolean().optional(),
});

export const notificationRouter = router({
  // Get unread notification count
  getUnreadCount: procedure.query(async ({ ctx }) => {
    const userId = ensureAuth(ctx);

    const unread = await ctx.db
      .select()
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.read, 0)));

    return { count: unread.length };
  }),

  // Get paginated notifications
  getNotifications: procedure
    .input(getNotificationsSchema)
    .query(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      const filters = [eq(notifications.userId, userId)];

      // Filter unread only if requested
      if (input.unreadOnly) {
        filters.push(eq(notifications.read, 0));
      }

      // Get total count
      const countResult = await ctx.db
        .select()
        .from(notifications)
        .where(and(...filters));
      const total = countResult.length;

      // Apply pagination
      const offset = (input.page - 1) * input.limit;
      const notificationsList = await ctx.db
        .select()
        .from(notifications)
        .where(and(...filters))
        .orderBy(desc(notifications.createdAt))
        .limit(input.limit)
        .offset(offset);

      return {
        notifications: notificationsList,
        total,
        page: input.page,
        limit: input.limit,
        totalPages: Math.ceil(total / input.limit),
      };
    }),

  // Mark single notification as read
  markAsRead: procedure
    .input(markAsReadSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      // Verify notification belongs to user
      const notification = await ctx.db
        .select()
        .from(notifications)
        .where(eq(notifications.id, input.notificationId))
        .limit(1);

      if (
        notification.length === 0 ||
        notification[0].userId !== userId
      ) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Notification not found',
        });
      }

      await ctx.db
        .update(notifications)
        .set({ read: 1 })
        .where(eq(notifications.id, input.notificationId));

      return { success: true };
    }),

  // Mark all notifications as read
  markAllAsRead: procedure
    .mutation(async ({ ctx }) => {
      const userId = ensureAuth(ctx);

      await ctx.db
        .update(notifications)
        .set({ read: 1 })
        .where(eq(notifications.userId, userId));

      return { success: true };
    }),

  // Get user's notification preferences
  getPreferences: procedure
    .query(async ({ ctx }) => {
      const userId = ensureAuth(ctx);

      const prefs = await ctx.db
        .select()
        .from(notificationPreferences)
        .where(eq(notificationPreferences.userId, userId))
        .limit(1);

      // Return preferences or defaults if none exist
      if (prefs.length === 0) {
        return {
          orderPlacedEmail: true,
          orderConfirmedEmail: true,
          orderShippedEmail: true,
          deliveryEmail: true,
          orderPlacedSms: false,
          orderConfirmedSms: false,
          orderShippedSms: false,
          deliverySms: false,
          orderPlacedPush: true,
          orderConfirmedPush: true,
          orderShippedPush: true,
          deliveryPush: true,
        };
      }

      return prefs[0];
    }),

  // Update user's notification preferences
  updatePreferences: procedure
    .input(updatePreferencesSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      // Get existing preferences
      const existing = await ctx.db
        .select()
        .from(notificationPreferences)
        .where(eq(notificationPreferences.userId, userId))
        .limit(1);

      const updateData = {
        ...(input.orderPlacedEmail !== undefined && {
          orderPlacedEmail: input.orderPlacedEmail ? 1 : 0,
        }),
        ...(input.orderConfirmedEmail !== undefined && {
          orderConfirmedEmail: input.orderConfirmedEmail ? 1 : 0,
        }),
        ...(input.orderShippedEmail !== undefined && {
          orderShippedEmail: input.orderShippedEmail ? 1 : 0,
        }),
        ...(input.deliveryEmail !== undefined && {
          deliveryEmail: input.deliveryEmail ? 1 : 0,
        }),
        ...(input.orderPlacedSms !== undefined && {
          orderPlacedSms: input.orderPlacedSms ? 1 : 0,
        }),
        ...(input.orderConfirmedSms !== undefined && {
          orderConfirmedSms: input.orderConfirmedSms ? 1 : 0,
        }),
        ...(input.orderShippedSms !== undefined && {
          orderShippedSms: input.orderShippedSms ? 1 : 0,
        }),
        ...(input.deliverySms !== undefined && {
          deliverySms: input.deliverySms ? 1 : 0,
        }),
        ...(input.orderPlacedPush !== undefined && {
          orderPlacedPush: input.orderPlacedPush ? 1 : 0,
        }),
        ...(input.orderConfirmedPush !== undefined && {
          orderConfirmedPush: input.orderConfirmedPush ? 1 : 0,
        }),
        ...(input.orderShippedPush !== undefined && {
          orderShippedPush: input.orderShippedPush ? 1 : 0,
        }),
        ...(input.deliveryPush !== undefined && {
          deliveryPush: input.deliveryPush ? 1 : 0,
        }),
        updatedAt: new Date(),
      };

      if (existing.length === 0) {
        // Create new preferences
        await ctx.db.insert(notificationPreferences).values({
          userId,
          ...updateData,
        });
      } else {
        // Update existing
        await ctx.db
          .update(notificationPreferences)
          .set(updateData)
          .where(eq(notificationPreferences.userId, userId));
      }

      return { success: true };
    }),
});
