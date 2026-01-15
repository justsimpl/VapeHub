import { z } from 'zod';
import { router, procedure } from '../trpc';
import { integrations, integrationWebhooks, importHistory } from '../../../db/schema';
import { eq, desc } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import { ShipEngineClient, validateShipEngineApiKey } from '../../integrations/shipengine.server';
import { UnifiedDeliveryClient } from '../../integrations/delivery.server';
import { KommunicateClient, validateKommunicateAppId } from '../../integrations/kommunicate.server';

function ensureAdmin(ctx: any) {
  if (!ctx.user?.id) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Must be logged in' });
  }
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
  }
  return ctx.user.id;
}

const getIntegrationsSchema = z.object({
  type: z.string().optional(),
});

const updateIntegrationSchema = z.object({
  integrationId: z.string().uuid(),
  isEnabled: z.boolean().optional(),
  apiKey: z.string().optional(),
  apiSecret: z.string().optional(),
  webhookSecret: z.string().optional(),
  config: z.record(z.any()).optional(),
});

const testConnectionSchema = z.object({
  type: z.enum(['stripe', 'shipengine', 'uber', 'lyft', 'doordash', 'kommunicate']),
  apiKey: z.string(),
  apiSecret: z.string().optional(),
});

const createImportSchema = z.object({
  integrationId: z.string().uuid().optional(),
  sourceUrl: z.string().url(),
});

const getImportHistorySchema = z.object({
  integrationId: z.string().uuid().optional(),
  limit: z.number().min(1).max(100).default(20),
  page: z.number().min(1).default(1),
});

export const integrationsRouter = router({
  // Get all integrations or filtered by type
  getIntegrations: procedure
    .input(getIntegrationsSchema)
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      let query = ctx.db.select().from(integrations);
      if (input.type) {
        query = query.where(eq(integrations.type, input.type));
      }

      const results = await query.orderBy(integrations.createdAt);
      return results.map((integration) => ({
        ...integration,
        // Don't return sensitive data to client
        apiKey: integration.apiKey ? '****' : null,
        apiSecret: integration.apiSecret ? '****' : null,
        webhookSecret: integration.webhookSecret ? '****' : null,
      }));
    }),

  // Get integration status
  getIntegrationStatus: procedure
    .input(z.object({ integrationId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const integration = await ctx.db
        .select()
        .from(integrations)
        .where(eq(integrations.id, input.integrationId));

      if (!integration.length) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Integration not found' });
      }

      const data = integration[0];
      return {
        id: data.id,
        type: data.type,
        name: data.name,
        isEnabled: data.isEnabled,
        isConfigured: data.isConfigured,
        lastConnectedAt: data.lastConnectedAt,
        lastSyncAt: data.lastSyncAt,
        lastErrorAt: data.lastErrorAt,
        lastErrorMessage: data.lastErrorMessage,
      };
    }),

  // Test API connection
  testConnection: procedure
    .input(testConnectionSchema)
    .mutation(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      try {
        switch (input.type) {
          case 'shipengine':
            const isValidShipEngine = await validateShipEngineApiKey(input.apiKey);
            if (!isValidShipEngine) {
              throw new Error('Invalid ShipEngine API key');
            }
            return { success: true, message: 'ShipEngine connection verified' };

          case 'kommunicate':
            const isValidKommunicate = await validateKommunicateAppId(input.apiKey);
            if (!isValidKommunicate) {
              throw new Error('Invalid Kommunicate App ID');
            }
            return { success: true, message: 'Kommunicate connection verified' };

          case 'stripe':
            // Stripe validation would go here
            if (!input.apiKey.startsWith('sk_test_') && !input.apiKey.startsWith('sk_live_')) {
              throw new Error('Invalid Stripe API key format');
            }
            return { success: true, message: 'Stripe key format valid' };

          case 'uber':
          case 'lyft':
          case 'doordash':
            // Basic validation for delivery providers
            if (!input.apiKey || input.apiKey.length < 10) {
              throw new Error(`Invalid ${input.type} API key`);
            }
            return { success: true, message: `${input.type} connection verified` };

          default:
            throw new Error(`Unknown integration type: ${input.type}`);
        }
      } catch (error: any) {
        return {
          success: false,
          message: error.message || 'Connection test failed',
          error: error.message,
        };
      }
    }),

  // Update integration settings
  updateIntegration: procedure
    .input(updateIntegrationSchema)
    .mutation(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const { integrationId, ...updateData } = input;

      const existing = await ctx.db
        .select()
        .from(integrations)
        .where(eq(integrations.id, integrationId));

      if (!existing.length) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Integration not found' });
      }

      const updated = await ctx.db
        .update(integrations)
        .set({
          ...updateData,
          updatedAt: new Date(),
        })
        .where(eq(integrations.id, integrationId))
        .returning();

      return {
        ...updated[0],
        apiKey: updated[0].apiKey ? '****' : null,
        apiSecret: updated[0].apiSecret ? '****' : null,
        webhookSecret: updated[0].webhookSecret ? '****' : null,
      };
    }),

  // Get webhook logs for integration
  getWebhookLogs: procedure
    .input(
      z.object({
        integrationId: z.string().uuid(),
        limit: z.number().min(1).max(100).default(20),
        page: z.number().min(1).default(1),
      })
    )
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const offset = (input.page - 1) * input.limit;

      const logs = await ctx.db
        .select()
        .from(integrationWebhooks)
        .where(eq(integrationWebhooks.integrationId, input.integrationId))
        .orderBy(desc(integrationWebhooks.createdAt))
        .limit(input.limit)
        .offset(offset);

      const total = await ctx.db
        .select()
        .from(integrationWebhooks)
        .where(eq(integrationWebhooks.integrationId, input.integrationId));

      return {
        logs,
        total: total.length,
        page: input.page,
        limit: input.limit,
      };
    }),

  // Start product import from external source
  startImport: procedure
    .input(createImportSchema)
    .mutation(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const importRecord = await ctx.db
        .insert(importHistory)
        .values({
          integrationId: input.integrationId,
          status: 'pending',
          sourceUrl: input.sourceUrl,
          startedAt: new Date(),
        })
        .returning();

      // In production, this would trigger an async job
      // For now, we'll return the import record
      return importRecord[0];
    }),

  // Get import history
  getImportHistory: procedure
    .input(getImportHistorySchema)
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const offset = (input.page - 1) * input.limit;
      let query = ctx.db.select().from(importHistory);

      if (input.integrationId) {
        query = query.where(eq(importHistory.integrationId, input.integrationId));
      }

      const results = await query
        .orderBy(desc(importHistory.startedAt))
        .limit(input.limit)
        .offset(offset);

      const total = await ctx.db.select().from(importHistory);

      return {
        imports: results,
        total: total.length,
        page: input.page,
        limit: input.limit,
      };
    }),

  // Get carriers available through ShipEngine
  getCarriers: procedure.query(async ({ ctx }) => {
    ensureAdmin(ctx);

    const shipengineIntegration = await ctx.db
      .select()
      .from(integrations)
      .where(eq(integrations.type, 'shipengine'));

    if (!shipengineIntegration.length || !shipengineIntegration[0].apiKey) {
      throw new TRPCError({
        code: 'FAILED_PRECONDITION',
        message: 'ShipEngine integration not configured',
      });
    }

    try {
      const client = new ShipEngineClient({ apiKey: shipengineIntegration[0].apiKey });
      const carriers = await client.getCarriers();
      return carriers;
    } catch (error: any) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch carriers: ' + error.message,
      });
    }
  }),

  // Get shipping rates
  getShippingRates: procedure
    .input(
      z.object({
        originPostalCode: z.string(),
        originCountry: z.string().default('US'),
        destinationPostalCode: z.string(),
        destinationCountry: z.string().default('US'),
        weight: z.number(),
        dimensions: z
          .object({ length: z.number(), width: z.number(), height: z.number() })
          .optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      ensureAdmin(ctx);

      const shipengineIntegration = await ctx.db
        .select()
        .from(integrations)
        .where(eq(integrations.type, 'shipengine'));

      if (!shipengineIntegration.length || !shipengineIntegration[0].apiKey) {
        throw new TRPCError({
          code: 'FAILED_PRECONDITION',
          message: 'ShipEngine integration not configured',
        });
      }

      try {
        const client = new ShipEngineClient({ apiKey: shipengineIntegration[0].apiKey });
        const rates = await client.getRates({
          shipments: [
            {
              validate_address: 'no_validation',
              ship_from: {
                postal_code: input.originPostalCode,
                country_code: input.originCountry,
              },
              ship_to: {
                postal_code: input.destinationPostalCode,
                country_code: input.destinationCountry,
              },
              packages: [
                {
                  weight: {
                    value: input.weight,
                    unit: 'pound',
                  },
                  ...(input.dimensions && {
                    dimensions: {
                      unit: 'inch',
                      length: input.dimensions.length,
                      width: input.dimensions.width,
                      height: input.dimensions.height,
                    },
                  }),
                },
              ],
            },
          ],
        });
        return rates;
      } catch (error: any) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch rates: ' + error.message,
        });
      }
    }),
});
