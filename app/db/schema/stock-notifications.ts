import { pgTable, uuid, varchar, timestamp } from 'drizzle-orm/pg-core';
import { products } from './products';
import { productVariants } from './product-variants';

export const stockNotifications = pgTable('stock_notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull(),
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  variantId: uuid('variant_id').references(() => productVariants.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  notifiedAt: timestamp('notified_at')
});

// Types for TypeScript
export type StockNotification = typeof stockNotifications.$inferSelect;
export type NewStockNotification = typeof stockNotifications.$inferInsert;
