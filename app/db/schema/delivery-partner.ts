import { pgTable, uuid, varchar, decimal, integer, timestamp, text, doublePrecision, index } from 'drizzle-orm/pg-core';
import { users } from './auth';
import { orders } from './orders';

// Delivery partner profile table
export const deliveryPartners = pgTable('delivery_partners', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  status: varchar('status', { length: 50 }).notNull().default('active'), // 'active', 'inactive', 'suspended'
  vehicleType: varchar('vehicle_type', { length: 50 }).notNull(), // 'car', 'bike', 'scooter', 'walking'
  licenseNumber: varchar('license_number', { length: 100 }),
  licenseExpiry: timestamp('license_expiry'),
  insuranceProvider: varchar('insurance_provider', { length: 255 }),
  insuranceExpiry: timestamp('insurance_expiry'),
  currentLat: doublePrecision('current_lat'),
  currentLng: doublePrecision('current_lng'),
  isAvailable: integer('is_available').notNull().default(1), // 1 = true, 0 = false for SQLite compatibility
  rating: decimal('rating', { precision: 3, scale: 2 }).default('5.00'),
  totalDeliveries: integer('total_deliveries').notNull().default(0),
  totalEarnings: decimal('total_earnings', { precision: 10, scale: 2 }).notNull().default('0'),
  bankAccountNumber: varchar('bank_account_number', { length: 255 }),
  bankRoutingNumber: varchar('bank_routing_number', { length: 50 }),
  bankHolderName: varchar('bank_holder_name', { length: 255 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
}, (table) => [
  index('delivery_partners_user_id_idx').on(table.userId),
  index('delivery_partners_status_idx').on(table.status),
  index('delivery_partners_available_idx').on(table.isAvailable),
]);

// Partner delivery assignments - links delivery partners to delivery tracking orders
export const partnerDeliveryAssignments = pgTable('partner_delivery_assignments', {
  id: uuid('id').primaryKey().defaultRandom(),
  partnerId: uuid('partner_id').notNull().references(() => deliveryPartners.id, { onDelete: 'cascade' }),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  status: varchar('status', { length: 50 }).notNull().default('pending'), // 'pending', 'accepted', 'pickup', 'in_transit', 'delivered', 'cancelled'
  pickupLat: doublePrecision('pickup_lat'),
  pickupLng: doublePrecision('pickup_lng'),
  pickupAddress: text('pickup_address'),
  dropoffLat: doublePrecision('dropoff_lat'),
  dropoffLng: doublePrecision('dropoff_lng'),
  dropoffAddress: text('dropoff_address'),
  estimatedDistance: decimal('estimated_distance', { precision: 8, scale: 2 }), // in miles
  estimatedDuration: integer('estimated_duration'), // in minutes
  estimatedEarnings: decimal('estimated_earnings', { precision: 10, scale: 2 }),
  actualEarnings: decimal('actual_earnings', { precision: 10, scale: 2 }),
  tip: decimal('tip', { precision: 10, scale: 2 }).default('0'),
  bonus: decimal('bonus', { precision: 10, scale: 2 }).default('0'),
  notes: text('notes'),
  proofOfDeliveryPhoto: text('proof_of_delivery_photo'),
  acceptedAt: timestamp('accepted_at'),
  pickupAt: timestamp('pickup_at'),
  deliveredAt: timestamp('delivered_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
}, (table) => [
  index('partner_delivery_assignments_partner_id_idx').on(table.partnerId),
  index('partner_delivery_assignments_order_id_idx').on(table.orderId),
  index('partner_delivery_assignments_status_idx').on(table.status),
  index('partner_delivery_assignments_created_at_idx').on(table.createdAt),
]);

// Partner earnings table - tracks earnings per delivery
export const partnerEarnings = pgTable('partner_earnings', {
  id: uuid('id').primaryKey().defaultRandom(),
  partnerId: uuid('partner_id').notNull().references(() => deliveryPartners.id, { onDelete: 'cascade' }),
  assignmentId: uuid('assignment_id').references(() => partnerDeliveryAssignments.id, { onDelete: 'set null' }),
  baseEarnings: decimal('base_earnings', { precision: 10, scale: 2 }).notNull(),
  tip: decimal('tip', { precision: 10, scale: 2 }).notNull().default('0'),
  bonus: decimal('bonus', { precision: 10, scale: 2 }).notNull().default('0'),
  totalEarnings: decimal('total_earnings', { precision: 10, scale: 2 }).notNull(),
  status: varchar('status', { length: 50 }).notNull().default('pending'), // 'pending', 'paid', 'cancelled'
  paidAt: timestamp('paid_at'),
  earnedDate: timestamp('earned_date').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
}, (table) => [
  index('partner_earnings_partner_id_idx').on(table.partnerId),
  index('partner_earnings_status_idx').on(table.status),
  index('partner_earnings_earned_date_idx').on(table.earnedDate),
]);

// Types
export type DeliveryPartner = typeof deliveryPartners.$inferSelect;
export type NewDeliveryPartner = typeof deliveryPartners.$inferInsert;
export type PartnerDeliveryAssignment = typeof partnerDeliveryAssignments.$inferSelect;
export type NewPartnerDeliveryAssignment = typeof partnerDeliveryAssignments.$inferInsert;
export type PartnerEarnings = typeof partnerEarnings.$inferSelect;
export type NewPartnerEarnings = typeof partnerEarnings.$inferInsert;
