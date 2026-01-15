import { pgTable, uuid, timestamp, index, primaryKey, varchar, boolean } from 'drizzle-orm/pg-core';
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

// Wishlist shares table for tracking shareable links
export const wishlistShares = pgTable('wishlist_shares', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  shareToken: uuid('share_token').notNull().unique(),
  isPublic: boolean('is_public').notNull().default(true),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at').notNull().defaultNow()
}, (table) => [
  index('wishlist_shares_user_id_idx').on(table.userId),
  index('wishlist_shares_token_idx').on(table.shareToken),
  index('wishlist_shares_expires_idx').on(table.expiresAt)
]);

// Types
export type Wishlist = typeof wishlists.$inferSelect;
export type NewWishlist = typeof wishlists.$inferInsert;
export type WishlistShare = typeof wishlistShares.$inferSelect;
export type NewWishlistShare = typeof wishlistShares.$inferInsert;
