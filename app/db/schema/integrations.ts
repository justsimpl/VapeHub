import { pgTable, uuid, varchar, text, timestamp, boolean, jsonb, index } from 'drizzle-orm/pg-core';

// Integration settings table - stores API keys and config for all integrations
export const integrations = pgTable('integrations', {
  id: uuid('id').primaryKey().defaultRandom(),
  type: varchar('type', { length: 50 }).notNull(), // 'stripe', 'shipengine', 'uber', 'lyft', 'doordash', 'kommunicate'
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  apiKey: text('api_key'), // Encrypted in production
  apiSecret: text('api_secret'), // Encrypted in production
  webhookSecret: text('webhook_secret'), // For verifying webhooks
  webhookUrl: varchar('webhook_url', { length: 255 }),
  config: jsonb('config').$type<Record<string, any>>(), // Additional settings
  isEnabled: boolean('is_enabled').notNull().default(false),
  isConfigured: boolean('is_configured').notNull().default(false),
  lastConnectedAt: timestamp('last_connected_at'),
  lastSyncAt: timestamp('last_sync_at'),
  lastErrorAt: timestamp('last_error_at'),
  lastErrorMessage: text('last_error_message'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => [
  index('integrations_type_idx').on(table.type),
  index('integrations_enabled_idx').on(table.isEnabled),
]);

// Integration webhook logs - track webhook events and status
export const integrationWebhooks = pgTable('integration_webhooks', {
  id: uuid('id').primaryKey().defaultRandom(),
  integrationId: uuid('integration_id').notNull().references(() => integrations.id, { onDelete: 'cascade' }),
  eventType: varchar('event_type', { length: 100 }).notNull(), // 'shipment_tracking', 'delivery_status', etc.
  payload: jsonb('payload').$type<Record<string, any>>().notNull(),
  status: varchar('status', { length: 50 }).notNull().default('pending'), // 'pending', 'processed', 'failed'
  errorMessage: text('error_message'),
  processedAt: timestamp('processed_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => [
  index('integration_webhooks_integration_id_idx').on(table.integrationId),
  index('integration_webhooks_status_idx').on(table.status),
  index('integration_webhooks_created_at_idx').on(table.createdAt),
]);

// Import history - track product data imports
export const importHistory = pgTable('import_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  integrationId: uuid('integration_id').references(() => integrations.id, { onDelete: 'set null' }),
  status: varchar('status', { length: 50 }).notNull(), // 'pending', 'processing', 'completed', 'failed'
  totalRecords: varchar('total_records', { length: 10 }),
  successRecords: varchar('success_records', { length: 10 }).default('0'),
  failureRecords: varchar('failure_records', { length: 10 }).default('0'),
  errorDetails: text('error_details'),
  startedAt: timestamp('started_at').notNull().defaultNow(),
  completedAt: timestamp('completed_at'),
  nextScheduledAt: timestamp('next_scheduled_at'),
  sourceUrl: varchar('source_url', { length: 255 }),
}, (table) => [
  index('import_history_integration_id_idx').on(table.integrationId),
  index('import_history_status_idx').on(table.status),
  index('import_history_created_at_idx').on(table.startedAt),
]);

// Types
export type Integration = typeof integrations.$inferSelect;
export type NewIntegration = typeof integrations.$inferInsert;
export type IntegrationWebhook = typeof integrationWebhooks.$inferSelect;
export type NewIntegrationWebhook = typeof integrationWebhooks.$inferInsert;
export type ImportHistory = typeof importHistory.$inferSelect;
export type NewImportHistory = typeof importHistory.$inferInsert;
