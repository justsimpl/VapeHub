import { pgTable, uuid, timestamp, index } from 'drizzle-orm/pg-core';
import { users } from './auth';
import { products } from './products';

export const productViews = pgTable('product_views', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  viewedAt: timestamp('viewed_at').notNull().defaultNow()
}, (table) => [
  index('product_views_user_id_idx').on(table.userId),
  index('product_views_product_id_idx').on(table.productId),
  index('product_views_user_product_idx').on(table.userId, table.productId)
]);

// Types
export type ProductView = typeof productViews.$inferSelect;
export type NewProductView = typeof productViews.$inferInsert;
