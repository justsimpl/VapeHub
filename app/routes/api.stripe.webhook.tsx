import type { Route } from './+types/api.stripe.webhook';
import { verifyWebhookSignature, retrieveCheckoutSession } from '~/server/stripe.server';
import { db } from '~/db/index.server';
import { orders } from '~/db/schema';
import { eq } from 'drizzle-orm';

/**
 * POST /api/stripe/webhook
 * Handles Stripe webhook events for payment confirmations
 */
export async function action({ request }: Route.ActionArgs) {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  try {
    // Get the raw body for signature verification
    const bodyText = await request.text();
    const signature = request.headers.get('stripe-signature');

    if (!signature) {
      return new Response('Missing stripe-signature header', { status: 400 });
    }

    // Verify webhook signature
    let event;
    try {
      event = verifyWebhookSignature(bodyText, signature);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid signature';
      console.error('Webhook signature verification failed:', message);
      return new Response('Invalid signature', { status: 401 });
    }

    // Handle different event types
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        console.log('Checkout session completed:', session.id);

        // Update order status if we have the order ID in metadata
        if (session.metadata?.orderId) {
          const orderId = session.metadata.orderId;
          await db
            .update(orders)
            .set({
              status: 'confirmed',
              stripeSessionId: session.id,
              updatedAt: new Date()
            })
            .where(eq(orders.id, orderId));

          console.log(`Order ${orderId} confirmed`);
        }

        return new Response(JSON.stringify({ received: true }), { status: 200 });
      }

      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object;
        console.log('Payment intent succeeded:', paymentIntent.id);

        // Update order with payment intent ID
        if (paymentIntent.metadata?.orderId) {
          const orderId = paymentIntent.metadata.orderId;
          await db
            .update(orders)
            .set({
              status: 'processing',
              paymentIntentId: paymentIntent.id,
              updatedAt: new Date()
            })
            .where(eq(orders.id, orderId));

          console.log(`Order ${orderId} payment processed`);
        }

        return new Response(JSON.stringify({ received: true }), { status: 200 });
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object;
        console.log('Payment intent failed:', paymentIntent.id);

        // Update order status to cancelled
        if (paymentIntent.metadata?.orderId) {
          const orderId = paymentIntent.metadata.orderId;
          await db
            .update(orders)
            .set({
              status: 'cancelled',
              updatedAt: new Date()
            })
            .where(eq(orders.id, orderId));

          console.log(`Order ${orderId} payment failed`);
        }

        return new Response(JSON.stringify({ received: true }), { status: 200 });
      }

      default:
        console.log('Unhandled event type:', event.type);
        return new Response(JSON.stringify({ received: true }), { status: 200 });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Webhook error:', message);
    return new Response(JSON.stringify({ error: message }), { status: 500 });
  }
}
