import {
  pgTable,
  uuid,
  varchar,
  decimal,
  integer,
  timestamp,
  text,
  jsonb,
  doublePrecision,
} from 'drizzle-orm/pg-core';
import { users } from './auth';
import { products } from './products';
import { productVariants } from './product-variants';

// Fulfillment type enum values
export const FULFILLMENT_TYPES = {
  SHIPPING: 'shipping',
  PICKUP: 'pickup',
  DELIVERY: 'delivery'
} as const;

export type FulfillmentType = typeof FULFILLMENT_TYPES[keyof typeof FULFILLMENT_TYPES];

// Order Status enum values
export const ORDER_STATUSES = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled'
} as const;

export type OrderStatus = typeof ORDER_STATUSES[keyof typeof ORDER_STATUSES];

// Addresses table - stores user's saved addresses
export const addresses = pgTable('addresses', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 50 }).notNull(), // 'shipping', 'billing', 'both'
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  street1: varchar('street1', { length: 255 }).notNull(),
  street2: varchar('street2', { length: 255 }),
  city: varchar('city', { length: 100 }).notNull(),
  state: varchar('state', { length: 50 }).notNull(),
  zipCode: varchar('zip_code', { length: 20 }).notNull(),
  country: varchar('country', { length: 100 }).notNull().default('US'),
  phone: varchar('phone', { length: 20 }).notNull(),
  isDefault: integer('is_default').notNull().default(0), // SQLite uses 0/1 for boolean
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
});

// Orders table - main orders data
export const orders = pgTable('orders', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  status: varchar('status', { length: 50 }).notNull().default('pending'),
  fulfillmentType: varchar('fulfillment_type', { length: 50 }).notNull(), // 'shipping', 'pickup', 'delivery'
  subtotal: decimal('subtotal', { precision: 10, scale: 2 }).notNull(),
  discount: decimal('discount', { precision: 10, scale: 2 }).notNull().default('0'),
  discountCode: varchar('discount_code', { length: 50 }),
  shippingCost: decimal('shipping_cost', { precision: 10, scale: 2 }).default('0'),
  tax: decimal('tax', { precision: 10, scale: 2 }).notNull(),
  total: decimal('total', { precision: 10, scale: 2 }).notNull(),
  shippingAddressId: uuid('shipping_address_id').references(() => addresses.id),
  billingAddressId: uuid('billing_address_id').references(() => addresses.id),
  paymentIntentId: varchar('payment_intent_id', { length: 255 }), // Stripe payment intent ID
  stripeSessionId: varchar('stripe_session_id', { length: 255 }), // Stripe checkout session ID
  paymentMethod: varchar('payment_method', { length: 50 }), // 'card', 'check', 'gift_card', etc.
  notes: text('notes'),
  estimatedDeliveryDate: timestamp('estimated_delivery_date'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
});

// Order Items table - individual items in an order
export const orderItems = pgTable('order_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  productId: uuid('product_id').notNull().references(() => products.id),
  variantId: uuid('variant_id').references(() => productVariants.id),
  quantity: integer('quantity').notNull(),
  unitPrice: decimal('unit_price', { precision: 10, scale: 2 }).notNull(),
  total: decimal('total', { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow()
});

// Shipments table - tracks shipment information for orders
export const shipments = pgTable('shipments', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  carrier: varchar('carrier', { length: 50 }), // 'USPS', 'UPS', 'FedEx', 'local'
  trackingNumber: varchar('tracking_number', { length: 100 }),
  trackingUrl: text('tracking_url'),
  status: varchar('status', { length: 50 }).notNull().default('pending'), // 'pending', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered', 'failed'
  shippedAt: timestamp('shipped_at'),
  deliveredAt: timestamp('delivered_at'),
  lastTrackingEvent: text('last_tracking_event'),
  lastTrackingTime: timestamp('last_tracking_time'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
});

// Order Status History table - tracks status changes over time
export const orderStatusHistory = pgTable('order_status_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  fromStatus: varchar('from_status', { length: 50 }),
  toStatus: varchar('to_status', { length: 50 }).notNull(),
  reason: text('reason'),
  createdAt: timestamp('created_at').notNull().defaultNow()
});

// Delivery Tracking table - real-time tracking for local Dallas deliveries
export const deliveryTracking = pgTable('delivery_tracking', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  driverName: varchar('driver_name', { length: 100 }),
  driverPhone: varchar('driver_phone', { length: 20 }),
  vehicleDescription: varchar('vehicle_description', { length: 255 }),
  currentLat: doublePrecision('current_lat'),
  currentLng: doublePrecision('current_lng'),
  estimatedArrival: timestamp('estimated_arrival'),
  status: varchar('status', { length: 50 }).notNull().default('pending'), // 'assigned', 'on_the_way', 'arrived', 'completed'
  lastUpdated: timestamp('last_updated').notNull().defaultNow(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow()
});

// Types
export type Address = typeof addresses.$inferSelect;
export type NewAddress = typeof addresses.$inferInsert;
export type Order = typeof orders.$inferSelect;
export type NewOrder = typeof orders.$inferInsert;
export type OrderItem = typeof orderItems.$inferSelect;
export type NewOrderItem = typeof orderItems.$inferInsert;
export type Shipment = typeof shipments.$inferSelect;
export type NewShipment = typeof shipments.$inferInsert;
export type OrderStatusHistoryRecord = typeof orderStatusHistory.$inferSelect;
export type NewOrderStatusHistoryRecord = typeof orderStatusHistory.$inferInsert;
export type DeliveryTracking = typeof deliveryTracking.$inferSelect;
export type NewDeliveryTracking = typeof deliveryTracking.$inferInsert;

// Type for order with items
export interface OrderWithItems extends Order {
  items: OrderItem[];
  shipment?: Shipment | null;
  deliveryTracking?: DeliveryTracking | null;
  statusHistory?: OrderStatusHistoryRecord[];
}

// Type for address form
export interface AddressFormData {
  firstName: string;
  lastName: string;
  street1: string;
  street2?: string;
  city: string;
  state: string;
  zipCode: string;
  country?: string;
  phone: string;
  isDefault?: boolean;
}

// Type for checkout data
export interface CheckoutData {
  fulfillmentType: FulfillmentType;
  shippingAddress?: Address;
  billingAddress?: Address;
  paymentMethod?: string;
}
