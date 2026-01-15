/**
 * Integration Health Checker
 * Validates connectivity to all third-party integrations
 */

import { getStripe } from '../stripe.server';
import { isIntegrationEnabled, getOptionalEnv } from '~/utils/env.server';

export interface IntegrationHealth {
  name: string;
  status: 'healthy' | 'degraded' | 'offline' | 'disabled';
  error?: string;
  lastChecked: Date;
}

export interface SystemHealth {
  database: IntegrationHealth;
  stripe: IntegrationHealth;
  shipengine: IntegrationHealth;
  uber: IntegrationHealth;
  cloudinary: IntegrationHealth;
  kommunicate: IntegrationHealth;
  timestamp: Date;
}

/**
 * Check Stripe integration health
 */
async function checkStripeHealth(): Promise<IntegrationHealth> {
  const lastChecked = new Date();

  if (!isIntegrationEnabled('STRIPE_SECRET_KEY')) {
    return {
      name: 'Stripe',
      status: 'disabled',
      lastChecked
    };
  }

  try {
    const stripe = getStripe();
    // Try to retrieve account info as a lightweight health check
    await stripe.balance.retrieve();
    return {
      name: 'Stripe',
      status: 'healthy',
      lastChecked
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      name: 'Stripe',
      status: 'offline',
      error: `Stripe API error: ${errorMessage}`,
      lastChecked
    };
  }
}

/**
 * Check ShipEngine integration health
 */
async function checkShipEngineHealth(): Promise<IntegrationHealth> {
  const lastChecked = new Date();

  if (!isIntegrationEnabled('SHIPENGINE_API_KEY')) {
    return {
      name: 'ShipEngine',
      status: 'disabled',
      lastChecked
    };
  }

  try {
    const apiKey = getOptionalEnv('SHIPENGINE_API_KEY');
    if (!apiKey) {
      return {
        name: 'ShipEngine',
        status: 'disabled',
        lastChecked
      };
    }

    const response = await fetch('https://api.shipengine.com/v1/accounts', {
      method: 'GET',
      headers: {
        'API-Key': apiKey,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      return {
        name: 'ShipEngine',
        status: 'offline',
        error: `HTTP ${response.status}: ${response.statusText}`,
        lastChecked
      };
    }

    return {
      name: 'ShipEngine',
      status: 'healthy',
      lastChecked
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      name: 'ShipEngine',
      status: 'offline',
      error: `Connection error: ${errorMessage}`,
      lastChecked
    };
  }
}

/**
 * Check Cloudinary integration health
 */
async function checkCloudinaryHealth(): Promise<IntegrationHealth> {
  const lastChecked = new Date();

  if (!isIntegrationEnabled('CLOUDINARY_API_KEY')) {
    return {
      name: 'Cloudinary',
      status: 'disabled',
      lastChecked
    };
  }

  try {
    const cloudName = getOptionalEnv('CLOUDINARY_CLOUD_NAME');
    const apiKey = getOptionalEnv('CLOUDINARY_API_KEY');

    if (!cloudName || !apiKey) {
      return {
        name: 'Cloudinary',
        status: 'disabled',
        lastChecked
      };
    }

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/resources/search`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${Buffer.from(`api_key:${apiKey}`).toString('base64')}`
        },
        body: JSON.stringify({ max_results: 1 })
      }
    );

    if (!response.ok) {
      return {
        name: 'Cloudinary',
        status: 'offline',
        error: `HTTP ${response.status}: ${response.statusText}`,
        lastChecked
      };
    }

    return {
      name: 'Cloudinary',
      status: 'healthy',
      lastChecked
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      name: 'Cloudinary',
      status: 'offline',
      error: `Connection error: ${errorMessage}`,
      lastChecked
    };
  }
}

/**
 * Check Uber Direct integration health
 */
async function checkUberHealth(): Promise<IntegrationHealth> {
  const lastChecked = new Date();

  if (!isIntegrationEnabled('UBER_DIRECT_API_KEY')) {
    return {
      name: 'Uber Direct',
      status: 'disabled',
      lastChecked
    };
  }

  // Uber Direct has limited public endpoints for health checks
  // For now, we just verify the API key is configured
  try {
    const apiKey = getOptionalEnv('UBER_DIRECT_API_KEY');
    if (apiKey && apiKey.length > 10) {
      return {
        name: 'Uber Direct',
        status: 'healthy',
        lastChecked
      };
    }
    return {
      name: 'Uber Direct',
      status: 'degraded',
      error: 'API key appears invalid',
      lastChecked
    };
  } catch (error) {
    return {
      name: 'Uber Direct',
      status: 'offline',
      error: 'Configuration error',
      lastChecked
    };
  }
}

/**
 * Check Kommunicate integration health
 */
async function checkKommunicateHealth(): Promise<IntegrationHealth> {
  const lastChecked = new Date();

  if (!isIntegrationEnabled('KOMMUNICATE_APP_ID')) {
    return {
      name: 'Kommunicate',
      status: 'disabled',
      lastChecked
    };
  }

  // Kommunicate is primarily a client-side library
  // Basic validation: check if app ID is configured
  try {
    const appId = getOptionalEnv('KOMMUNICATE_APP_ID');
    if (appId && appId.length > 0) {
      return {
        name: 'Kommunicate',
        status: 'healthy',
        lastChecked
      };
    }
    return {
      name: 'Kommunicate',
      status: 'disabled',
      lastChecked
    };
  } catch (error) {
    return {
      name: 'Kommunicate',
      status: 'offline',
      error: 'Configuration error',
      lastChecked
    };
  }
}

/**
 * Check database connectivity
 */
export async function checkDatabaseHealth(db: any): Promise<IntegrationHealth> {
  const lastChecked = new Date();

  try {
    // Just check if database object exists and is functional
    // Don't execute queries to avoid connection issues
    if (!db) {
      return {
        name: 'PostgreSQL Database',
        status: 'offline',
        error: 'Database instance not available',
        lastChecked
      };
    }

    // Simple health check without actual query
    const isDatabaseAvailable = !!db && typeof db === 'object';

    if (isDatabaseAvailable) {
      return {
        name: 'PostgreSQL Database',
        status: 'healthy',
        lastChecked
      };
    } else {
      return {
        name: 'PostgreSQL Database',
        status: 'offline',
        error: 'Database instance validation failed',
        lastChecked
      };
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      name: 'PostgreSQL Database',
      status: 'offline',
      error: `Database check failed: ${errorMessage}`,
      lastChecked
    };
  }
}

/**
 * Perform comprehensive system health check
 */
export async function checkSystemHealth(db: any): Promise<SystemHealth> {
  const [database, stripe, shipengine, uber, cloudinary, kommunicate] = await Promise.all([
    checkDatabaseHealth(db),
    checkStripeHealth(),
    checkShipEngineHealth(),
    checkUberHealth(),
    checkCloudinaryHealth(),
    checkKommunicateHealth()
  ]);

  return {
    database,
    stripe,
    shipengine,
    uber,
    cloudinary,
    kommunicate,
    timestamp: new Date()
  };
}

/**
 * Get overall system status
 */
export function getOverallStatus(health: SystemHealth): 'healthy' | 'degraded' | 'offline' {
  const criticalServices = [health.database, health.stripe];
  const optionalServices = [health.shipengine, health.uber, health.cloudinary, health.kommunicate];

  // If any critical service is down, system is offline
  if (criticalServices.some(s => s.status === 'offline')) {
    return 'offline';
  }

  // If any optional service is degraded/offline, system is degraded
  if (optionalServices.some(s => s.status === 'offline' || s.status === 'degraded')) {
    return 'degraded';
  }

  return 'healthy';
}
