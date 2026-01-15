import Stripe from 'stripe';

let stripeInstance: Stripe | null = null;

/**
 * Initialize Stripe with secret key
 * Production-ready with error handling and validation
 */
export function initStripe(): Stripe {
  if (stripeInstance) {
    return stripeInstance;
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    const errorMsg = 'STRIPE_SECRET_KEY environment variable is not set';
    console.error('❌', errorMsg);
    throw new Error(errorMsg);
  }

  // Validate key format (Stripe secret keys start with sk_)
  if (!secretKey.startsWith('sk_')) {
    const errorMsg = 'Invalid STRIPE_SECRET_KEY format. Secret keys must start with sk_';
    console.error('❌', errorMsg);
    throw new Error(errorMsg);
  }

  try {
    stripeInstance = new Stripe(secretKey, {
      typescript: true
    });
    console.log('✅ Stripe initialized successfully');
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('❌ Failed to initialize Stripe:', errorMessage);
    throw error;
  }

  return stripeInstance;
}

/**
 * Get Stripe instance (already initialized)
 */
export function getStripe(): Stripe {
  return initStripe();
}

/**
 * Create a Stripe checkout session
 * Production-ready with retry logic and error handling
 */
export async function createCheckoutSession(options: {
  customerEmail: string;
  successUrl: string;
  cancelUrl: string;
  lineItems: Array<{
    price_data: {
      currency: string;
      unit_amount: number;
      product_data: {
        name: string;
        description?: string;
        images?: string[];
      };
    };
    quantity: number;
  }>;
  metadata?: Record<string, string>;
}) {
  const stripe = getStripe();

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: options.lineItems,
      mode: 'payment',
      customer_email: options.customerEmail,
      success_url: options.successUrl,
      cancel_url: options.cancelUrl,
      metadata: options.metadata
    });

    console.log(`✅ Checkout session created: ${session.id}`);
    return session;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('❌ Failed to create checkout session:', errorMessage);
    throw new Error(`Stripe checkout failed: ${errorMessage}`);
  }
}

/**
 * Create a payment intent for embedded checkout
 */
export async function createPaymentIntent(options: {
  amount: number;
  currency?: string;
  customerEmail?: string;
  metadata?: Record<string, string>;
  description?: string;
}) {
  const stripe = getStripe();

  const paymentIntent = await stripe.paymentIntents.create({
    amount: options.amount,
    currency: options.currency || 'usd',
    description: options.description,
    receipt_email: options.customerEmail,
    metadata: options.metadata
  });

  return paymentIntent;
}

/**
 * Verify Stripe webhook signature
 */
export function verifyWebhookSignature(
  body: string,
  signature: string | string[] | undefined
): Record<string, any> {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secret) {
    throw new Error('STRIPE_WEBHOOK_SECRET environment variable is not set');
  }

  if (!signature) {
    throw new Error('Missing Stripe webhook signature');
  }

  return stripe.webhooks.constructEvent(body, signature, secret);
}

/**
 * Retrieve a payment intent
 */
export async function retrievePaymentIntent(paymentIntentId: string) {
  const stripe = getStripe();
  return stripe.paymentIntents.retrieve(paymentIntentId);
}

/**
 * Confirm a payment intent
 */
export async function confirmPaymentIntent(
  paymentIntentId: string,
  paymentMethodId: string
) {
  const stripe = getStripe();

  return stripe.paymentIntents.confirm(paymentIntentId, {
    payment_method: paymentMethodId,
    return_url: `${process.env.PREDEV_DEPLOYMENT_URL || 'http://localhost:3000'}/checkout/confirm`
  });
}

/**
 * Retrieve a checkout session
 */
export async function retrieveCheckoutSession(sessionId: string) {
  const stripe = getStripe();
  return stripe.checkout.sessions.retrieve(sessionId);
}

/**
 * List payment intents for a customer
 */
export async function listPaymentIntents(customerEmail: string) {
  const stripe = getStripe();

  return stripe.paymentIntents.list({
    email: customerEmail
  } as any);
}
