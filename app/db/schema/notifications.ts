import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  integer,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { orders } from './orders';

// Notification types
export const NOTIFICATION_TYPES = {
  ORDER_PLACED: 'order_placed',
  ORDER_CONFIRMED: 'order_confirmed',
  ORDER_SHIPPED: 'order_shipped',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  DELIVERY_FAILED: 'delivery_failed',
} as const;

export type NotificationType = typeof NOTIFICATION_TYPES[keyof typeof NOTIFICATION_TYPES];

// Notification channels
export const NOTIFICATION_CHANNELS = {
  EMAIL: 'email',
  SMS: 'sms',
  PUSH: 'push',
} as const;

export type NotificationChannel = typeof NOTIFICATION_CHANNELS[keyof typeof NOTIFICATION_CHANNELS];

// Notifications table - stores all user notifications
export const notifications = pgTable('notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  orderId: uuid('order_id').references(() => orders.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 50 }).notNull(), // order_placed, order_shipped, etc.
  title: varchar('title', { length: 255 }).notNull(),
  message: text('message').notNull(),
  channel: varchar('channel', { length: 50 }).notNull(), // email, sms, push
  read: integer('read').notNull().default(0),
  sentAt: timestamp('sent_at'),
  failedAt: timestamp('failed_at'),
  retryCount: integer('retry_count').notNull().default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// Notification Preferences table - user's notification settings
export const notificationPreferences = pgTable('notification_preferences', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  // Email preferences
  orderPlacedEmail: integer('order_placed_email').notNull().default(1),
  orderConfirmedEmail: integer('order_confirmed_email').notNull().default(1),
  orderShippedEmail: integer('order_shipped_email').notNull().default(1),
  deliveryEmail: integer('delivery_email').notNull().default(1),
  // SMS preferences
  orderPlacedSms: integer('order_placed_sms').notNull().default(0),
  orderConfirmedSms: integer('order_confirmed_sms').notNull().default(0),
  orderShippedSms: integer('order_shipped_sms').notNull().default(0),
  deliverySms: integer('delivery_sms').notNull().default(0),
  // Push preferences
  orderPlacedPush: integer('order_placed_push').notNull().default(1),
  orderConfirmedPush: integer('order_confirmed_push').notNull().default(1),
  orderShippedPush: integer('order_shipped_push').notNull().default(1),
  deliveryPush: integer('delivery_push').notNull().default(1),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// Types
export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;
export type NotificationPreference = typeof notificationPreferences.$inferSelect;
export type NewNotificationPreference = typeof notificationPreferences.$inferInsert;
