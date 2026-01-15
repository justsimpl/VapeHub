import { pgTable, uuid, varchar, decimal, text, jsonb, timestamp, boolean, integer } from 'drizzle-orm/pg-core';

// Define Categories table
export const categories = pgTable('categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  description: text('description'),
  imageUrl: text('image_url'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
});

// Define Products table
export const products = pgTable('products', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  price: decimal('price', { precision: 10, scale: 2 }).notNull(),
  salePrice: decimal('sale_price', { precision: 10, scale: 2 }),
  thumbnailUrl: text('thumbnail_url').notNull(),
  description: text('description'),
  category: varchar('category', { length: 255 }),
  brand: varchar('brand', { length: 255 }),
  inventory: integer('inventory').notNull().default(0),
  isFeatured: boolean('is_featured').notNull().default(false),
  isOnSale: boolean('is_on_sale').notNull().default(false),
  isNewArrival: boolean('is_new_arrival').notNull().default(false),
  dimensions: jsonb('dimensions').$type<{
    width: number;
    height: number;
    depth: number;
  }>(),
  model3DUrl: text('model_3d_url'),
  imageUrls: jsonb('image_urls').$type<string[]>().default([]),
  tags: jsonb('tags').$type<string[]>().default([]),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
});

// Types for TypeScript
export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert; 