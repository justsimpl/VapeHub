import { pgTable, uuid, varchar, text, timestamp, index, boolean } from 'drizzle-orm/pg-core';
import { users } from './auth';

// Saved payment methods table
export const savedPaymentMethods = pgTable('saved_payment_methods', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  stripePaymentMethodId: varchar('stripe_payment_method_id', { length: 255 }).notNull(),
  type: varchar('type', { length: 50 }).notNull(), // 'card', 'bank_account'
  last4: varchar('last4', { length: 4 }).notNull(),
  brand: varchar('brand', { length: 50 }), // 'visa', 'mastercard', 'amex', etc.
  expMonth: varchar('exp_month', { length: 2 }),
  expYear: varchar('exp_year', { length: 4 }),
  isDefault: boolean('is_default').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  index('saved_payment_methods_user_id_idx').on(table.userId),
  index('saved_payment_methods_stripe_id_idx').on(table.stripePaymentMethodId),
]);

// Types
export type SavedPaymentMethod = typeof savedPaymentMethods.$inferSelect;
export type NewSavedPaymentMethod = typeof savedPaymentMethods.$inferInsert;
