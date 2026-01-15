import {
  pgTable,
  uuid,
  varchar,
  jsonb,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';
import { users } from './auth';

// Activity log action types
export const ACTIVITY_ACTIONS = {
  ORDER_PLACED: 'order_placed',
  USER_REGISTERED: 'user_registered',
  PRODUCT_VIEWED: 'product_viewed',
  CHECKOUT_STARTED: 'checkout_started',
  PAYMENT_COMPLETED: 'payment_completed',
  PAYMENT_FAILED: 'payment_failed',
  ORDER_SHIPPED: 'order_shipped',
  ORDER_DELIVERED: 'order_delivered',
  PRODUCT_ADDED: 'product_added',
  PRODUCT_UPDATED: 'product_updated',
  PRODUCT_DELETED: 'product_deleted',
  WISHLIST_CREATED: 'wishlist_created',
  WISHLIST_UPDATED: 'wishlist_updated',
  USER_UPDATED: 'user_updated',
  REPORT_GENERATED: 'report_generated',
  FILTER_APPLIED: 'filter_applied',
  ANALYTICS_VIEWED: 'analytics_viewed',
} as const;

export type ActivityAction = typeof ACTIVITY_ACTIONS[keyof typeof ACTIVITY_ACTIONS];

// Entity types
export const ENTITY_TYPES = {
  ORDER: 'order',
  USER: 'user',
  PRODUCT: 'product',
  PAYMENT: 'payment',
  WISHLIST: 'wishlist',
} as const;

export type EntityType = typeof ENTITY_TYPES[keyof typeof ENTITY_TYPES];

// Activity logs table
export const activityLogs = pgTable(
  'activity_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    action: varchar('action', { length: 50 }).notNull(),
    entityType: varchar('entity_type', { length: 50 }).notNull(),
    entityId: uuid('entity_id'),
    metadata: jsonb('metadata'),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: varchar('user_agent', { length: 500 }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('activity_logs_user_id_idx').on(table.userId),
    index('activity_logs_action_idx').on(table.action),
    index('activity_logs_entity_idx').on(table.entityType, table.entityId),
    index('activity_logs_created_at_idx').on(table.createdAt),
  ]
);

// Types
export type ActivityLog = typeof activityLogs.$inferSelect;
export type NewActivityLog = typeof activityLogs.$inferInsert;
