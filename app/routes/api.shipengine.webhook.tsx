import type { Route } from './+types/api.shipengine.webhook';
import { db } from '~/db/index.server';
import { integrationWebhooks } from '~/db/schema';

export async function action({ request }: Route.ActionArgs) {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  try {
    const payload = await request.json();
    const signature = request.headers.get('x-shipengine-signature');

    // Log the webhook
    await db.insert(integrationWebhooks).values({
      integrationId: 'shipengine-placeholder', // In production, get from DB
      eventType: payload.event_type || 'shipment_tracking',
      payload,
      status: 'processed',
      processedAt: new Date(),
    });

    // Process based on event type
    if (payload.event_type === 'tracking_updated') {
      // Update shipment status in database
      // This is where you'd update orders.status, orders.trackingNumber, etc.
      console.log('Shipment tracking update:', payload);
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('ShipEngine webhook error:', error);

    // Log failed webhook
    await db.insert(integrationWebhooks).values({
      integrationId: 'shipengine-placeholder',
      eventType: 'error',
      payload: { error: error.message },
      status: 'failed',
      errorMessage: error.message,
      processedAt: new Date(),
    });

    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
