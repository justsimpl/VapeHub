import { pgTable, uuid, varchar, decimal, integer, timestamp, boolean, jsonb } from 'drizzle-orm/pg-core';
import { products } from './products';
import { productVariants } from './product-variants';
import { users } from './auth';

// Cart Items table - tracks user's active cart items
export const cartItems = pgTable('cart_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  variantId: uuid('variant_id').references(() => productVariants.id, { onDelete: 'cascade' }),
  quantity: integer('quantity').notNull().default(1),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
});

// Saved For Later table - tracks items user wants to save for future purchase
export const savedForLater = pgTable('saved_for_later', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  variantId: uuid('variant_id').references(() => productVariants.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').notNull().defaultNow()
});

// Promo Codes table - stores available discount codes
export const promoCodes = pgTable('promo_codes', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: varchar('code', { length: 50 }).notNull().unique(),
  description: varchar('description', { length: 255 }),
  discountType: varchar('discount_type', { length: 20 }).notNull(), // 'percentage' or 'fixed'
  discountValue: decimal('discount_value', { precision: 10, scale: 2 }).notNull(),
  minPurchase: decimal('min_purchase', { precision: 10, scale: 2 }), // Minimum purchase amount required
  maxUses: integer('max_uses'), // null = unlimited
  usedCount: integer('used_count').notNull().default(0),
  eligibleProducts: jsonb('eligible_products').$type<string[] | null>(), // null = all products eligible
  eligibleCategories: jsonb('eligible_categories').$type<string[] | null>(), // null = all categories eligible
  expiresAt: timestamp('expires_at'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
});

// Applied Promo Codes table - tracks which codes users have used
export const appliedPromoCodes = pgTable('applied_promo_codes', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  promoCodeId: uuid('promo_code_id').notNull().references(() => promoCodes.id, { onDelete: 'cascade' }),
  usedAt: timestamp('used_at').notNull().defaultNow()
});

// Types for TypeScript
export type CartItem = typeof cartItems.$inferSelect;
export type NewCartItem = typeof cartItems.$inferInsert;
export type SavedForLater = typeof savedForLater.$inferSelect;
export type NewSavedForLater = typeof savedForLater.$inferInsert;
export type PromoCode = typeof promoCodes.$inferSelect;
export type NewPromoCode = typeof promoCodes.$inferInsert;
export type AppliedPromoCode = typeof appliedPromoCodes.$inferSelect;
export type NewAppliedPromoCode = typeof appliedPromoCodes.$inferInsert;
