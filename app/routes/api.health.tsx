/**
 * Health Check API Endpoint
 * Returns system health status including database and integration connectivity
 */

import type { Route } from './+types/api.health';
import { db } from '~/db/index.server';
import { checkSystemHealth, getOverallStatus } from '~/server/integrations/health.server';

async function handleHealthCheck(): Promise<Response> {
  try {
    // Perform health check
    const health = await checkSystemHealth(db);
    const overallStatus = getOverallStatus(health);

    // Determine HTTP status code
    const statusCode = overallStatus === 'healthy' ? 200 : overallStatus === 'degraded' ? 200 : 503;

    return new Response(
      JSON.stringify({
        status: overallStatus,
        timestamp: new Date().toISOString(),
        services: {
          database: health.database,
          stripe: health.stripe,
          shipengine: health.shipengine,
          uber: health.uber,
          cloudinary: health.cloudinary,
          kommunicate: health.kommunicate
        },
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development'
      }),
      {
        status: statusCode,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Health check failed:', errorMessage);

    return new Response(
      JSON.stringify({
        status: 'offline',
        error: 'Health check failed',
        timestamp: new Date().toISOString(),
        message: process.env.NODE_ENV === 'production' ? 'Internal server error' : errorMessage
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}

// Handle GET requests
export async function loader(): Promise<Response> {
  return handleHealthCheck();
}

// Handle POST/other requests
export async function action(): Promise<Response> {
  return new Response(
    JSON.stringify({ error: 'Method not allowed' }),
    {
      status: 405,
      headers: {
        Allow: 'GET',
        'Content-Type': 'application/json'
      }
    }
  );
}
