import type { Route } from './+types/api.delivery.webhook';
import { db } from '~/db/index.server';
import { integrationWebhooks } from '~/db/schema';

export async function action({ request }: Route.ActionArgs) {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  try {
    const payload = await request.json();
    const url = new URL(request.url);
    const provider = url.searchParams.get('provider') || 'unknown';

    // Log the webhook
    await db.insert(integrationWebhooks).values({
      integrationId: `${provider}-placeholder`, // In production, get from DB
      eventType: payload.event_type || payload.status || 'delivery_update',
      payload,
      status: 'processed',
      processedAt: new Date(),
    });

    // Process based on provider and event type
    if (payload.event_type === 'delivery_status_changed' || payload.status) {
      // Update delivery status in database
      // This is where you'd update orders with delivery tracking info
      console.log(`${provider} delivery update:`, payload);
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Delivery webhook error:', error);

    // Log failed webhook
    await db.insert(integrationWebhooks).values({
      integrationId: 'delivery-placeholder',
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
