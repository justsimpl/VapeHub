import { pgTable, uuid, timestamp, index, primaryKey } from 'drizzle-orm/pg-core';
import { users } from './auth';
import { products } from './products';

export const wishlists = pgTable('wishlists', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').notNull().defaultNow()
}, (table) => [
  primaryKey({ columns: [table.userId, table.productId] }),
  index('wishlists_user_id_idx').on(table.userId),
  index('wishlists_product_id_idx').on(table.productId)
]);

// Types
export type Wishlist = typeof wishlists.$inferSelect;
export type NewWishlist = typeof wishlists.$inferInsert;
