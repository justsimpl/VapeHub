import { pgTable, uuid, varchar, decimal, integer, boolean, timestamp } from 'drizzle-orm/pg-core';
import { products } from './products';

export const productVariants = pgTable('product_variants', {
  id: uuid('id').primaryKey().defaultRandom(),
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  sku: varchar('sku', { length: 255 }).notNull().unique(),
  size: varchar('size', { length: 100 }),
  flavor: varchar('flavor', { length: 100 }),
  nicotineStrength: varchar('nicotine_strength', { length: 100 }),
  priceModifier: decimal('price_modifier', { precision: 10, scale: 2 }).default('0'),
  inventory: integer('inventory').notNull().default(0),
  isAvailable: boolean('is_available').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
});

// Types for TypeScript
export type ProductVariant = typeof productVariants.$inferSelect;
export type NewProductVariant = typeof productVariants.$inferInsert;
