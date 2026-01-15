import type { MetaFunction } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/admin.integrations.payments';
import { callTrpc } from '~/utils/trpc.server';
import { useFetcher } from 'react-router';
import { Card } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { ApiKeyInput } from '~/components/admin/integrations/ApiKeyInput';
import { ConnectionTest } from '~/components/admin/integrations/ConnectionTest';
import { WebhookConfig } from '~/components/admin/integrations/WebhookConfig';

export const meta: MetaFunction = () => {
  return [
    { title: 'Payment Gateways - VapeHub Admin' },
    { name: 'description', content: 'Configure payment processing' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user || user.role !== 'admin') {
    throw new Error('Unauthorized');
  }

  const integrations = await caller.integrations.getIntegrations({ type: 'stripe' });
  return { integrations };
}

export default function PaymentGatewaysPage({ loaderData }: Route.ComponentProps) {
  const { integrations } = loaderData;
  const stripeIntegration = integrations[0];
  const [apiKey, setApiKey] = useState(stripeIntegration?.apiKey || '');
  const [webhookSecret, setWebhookSecret] = useState(stripeIntegration?.webhookSecret || '');
  const fetcher = useFetcher();

  const handleTestConnection = async () => {
    return await fetch('/api/trpc/integrations.testConnection', {
      method: 'POST',
      body: JSON.stringify({
        type: 'stripe',
        apiKey,
      }),
    }).then((r) => r.json());
  };

  const handleSave = async () => {
    if (!stripeIntegration) return;

    const response = await fetch('/api/trpc/integrations.updateIntegration', {
      method: 'POST',
      body: JSON.stringify({
        integrationId: stripeIntegration.id,
        apiKey,
        webhookSecret,
        isEnabled: true,
      }),
    });

    if (response.ok) {
      // Reload page
      window.location.reload();
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-white">Stripe Payment Processing</h2>
        <p className="text-slate-400 mt-2">Configure Stripe for credit card and payment processing</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Configuration Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">API Configuration</h3>
            <div className="space-y-4">
              <ApiKeyInput
                label="Stripe API Key"
                value={apiKey}
                onChange={setApiKey}
                placeholder="sk_test_... or sk_live_..."
                helperText="Your Stripe secret API key. Find it in Stripe Dashboard > Developers > API Keys"
              />

              <ApiKeyInput
                label="Webhook Secret"
                value={webhookSecret}
                onChange={setWebhookSecret}
                placeholder="whsec_..."
                isSecretKey
                helperText="Webhook signing secret for verifying incoming events"
              />

              <div className="pt-4 flex gap-2">
                <Button
                  onClick={handleSave}
                  className="bg-cyan-600 hover:bg-cyan-500 text-white"
                >
                  Save Configuration
                </Button>
              </div>
            </div>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Test Connection</h3>
            <ConnectionTest onTest={handleTestConnection} />
          </Card>
        </div>

        {/* Info & Webhook */}
        <div className="space-y-6">
          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Integration Status</h3>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-slate-500">Status</p>
                <p className="text-sm font-medium text-white">
                  {stripeIntegration?.isEnabled ? (
                    <span className="text-green-400">✓ Connected</span>
                  ) : (
                    <span className="text-amber-400">⚠ Not Connected</span>
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Last Updated</p>
                <p className="text-sm text-slate-300">
                  {stripeIntegration?.updatedAt
                    ? new Date(stripeIntegration.updatedAt).toLocaleDateString()
                    : 'Never'}
                </p>
              </div>
            </div>
          </Card>

          <WebhookConfig
            webhookUrl="https://vapehub-924c.pre.dev/api/stripe/webhook"
            lastDeliveryStatus="success"
          />
        </div>
      </div>

      {/* Setup Instructions */}
      <Card className="bg-slate-800/50 border-slate-700/50 p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Setup Instructions</h3>
        <ol className="space-y-3 text-sm text-slate-300 list-decimal list-inside">
          <li>
            <strong>Get your API keys:</strong> Visit{' '}
            <a
              href="https://dashboard.stripe.com/apikeys"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-400 hover:underline"
            >
              Stripe Dashboard → Developers → API Keys
            </a>
          </li>
          <li>
            <strong>Copy secret key:</strong> Click "Reveal live key" and copy your secret API key
          </li>
          <li>
            <strong>Configure webhook:</strong> Go to Webhooks and add the webhook URL below
          </li>
          <li>
            <strong>Select events:</strong> Enable these events:
            <ul className="ml-6 mt-2 space-y-1 list-disc">
              <li>payment_intent.succeeded</li>
              <li>payment_intent.payment_failed</li>
              <li>charge.refunded</li>
              <li>customer.subscription.updated</li>
            </ul>
          </li>
          <li>
            <strong>Test:</strong> Click "Test Connection" above to verify your configuration
          </li>
        </ol>
      </Card>
    </div>
  );
}
