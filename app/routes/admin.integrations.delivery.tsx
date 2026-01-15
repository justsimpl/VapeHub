import type { MetaFunction } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/admin.integrations.delivery';
import { callTrpc } from '~/utils/trpc.server';
import { Card } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs';
import { ApiKeyInput } from '~/components/admin/integrations/ApiKeyInput';
import { ConnectionTest } from '~/components/admin/integrations/ConnectionTest';
import { WebhookConfig } from '~/components/admin/integrations/WebhookConfig';

export const meta: MetaFunction = () => {
  return [
    { title: 'Delivery Integrations - VapeHub Admin' },
    { name: 'description', content: 'Configure local delivery services' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user || user.role !== 'admin') {
    throw new Error('Unauthorized');
  }

  const integrations = await caller.integrations.getIntegrations({});
  const deliveryIntegrations = integrations.filter((i) =>
    ['uber', 'lyft', 'doordash'].includes(i.type)
  );

  return { deliveryIntegrations };
}

interface DeliveryProvider {
  type: 'uber' | 'lyft' | 'doordash';
  name: string;
  description: string;
  icon: string;
  serviceArea: string;
}

const providers: DeliveryProvider[] = [
  {
    type: 'uber',
    name: 'Uber Direct',
    description: 'On-demand delivery service',
    icon: '🚗',
    serviceArea: 'Dallas, TX metro',
  },
  {
    type: 'lyft',
    name: 'Lyft Delivery',
    description: 'Ride-sharing based delivery',
    icon: '🚕',
    serviceArea: 'Dallas, TX metro',
  },
  {
    type: 'doordash',
    name: 'DoorDash Drive',
    description: 'Food and goods delivery',
    icon: '📦',
    serviceArea: 'Dallas, TX metro',
  },
];

export default function DeliveryPage({ loaderData }: Route.ComponentProps) {
  const { deliveryIntegrations } = loaderData;
  const [activeProvider, setActiveProvider] = useState<'uber' | 'lyft' | 'doordash'>('uber');
  const [apiKeys, setApiKeys] = useState<Record<string, string>>({
    uber: deliveryIntegrations.find((i) => i.type === 'uber')?.apiKey || '',
    lyft: deliveryIntegrations.find((i) => i.type === 'lyft')?.apiKey || '',
    doordash: deliveryIntegrations.find((i) => i.type === 'doordash')?.apiKey || '',
  });

  const handleTestConnection = async (provider: string) => {
    return await fetch('/api/trpc/integrations.testConnection', {
      method: 'POST',
      body: JSON.stringify({
        type: provider,
        apiKey: apiKeys[provider],
      }),
    }).then((r) => r.json());
  };

  const handleSave = async (provider: string) => {
    const integration = deliveryIntegrations.find((i) => i.type === provider);
    if (!integration) return;

    const response = await fetch('/api/trpc/integrations.updateIntegration', {
      method: 'POST',
      body: JSON.stringify({
        integrationId: integration.id,
        apiKey: apiKeys[provider],
        isEnabled: true,
      }),
    });

    if (response.ok) {
      window.location.reload();
    }
  };

  const currentProvider = providers.find((p) => p.type === activeProvider)!;
  const currentIntegration = deliveryIntegrations.find((i) => i.type === activeProvider);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-white">Local Delivery Integrations</h2>
        <p className="text-slate-400 mt-2">Configure on-demand delivery services for Dallas area</p>
      </div>

      <Tabs
        value={activeProvider}
        onValueChange={(v) => setActiveProvider(v as 'uber' | 'lyft' | 'doordash')}
      >
        <TabsList className="grid w-full grid-cols-3 bg-slate-800/50 border border-slate-700/50">
          {providers.map((provider) => (
            <TabsTrigger
              key={provider.type}
              value={provider.type}
              className="data-[state=active]:bg-cyan-500/20"
            >
              <span className="mr-2">{provider.icon}</span>
              {provider.name}
            </TabsTrigger>
          ))}
        </TabsList>

        {providers.map((provider) => (
          <TabsContent key={provider.type} value={provider.type} className="mt-6">
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Configuration */}
              <div className="lg:col-span-2 space-y-6">
                <Card className="bg-slate-800/50 border-slate-700/50 p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">{provider.name} Setup</h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-slate-400 mb-2">{provider.description}</p>
                      <p className="text-xs text-slate-500">Service Area: {provider.serviceArea}</p>
                    </div>

                    <ApiKeyInput
                      label={`${provider.name} API Key`}
                      value={apiKeys[provider.type]}
                      onChange={(v) => setApiKeys({ ...apiKeys, [provider.type]: v })}
                      placeholder="Enter API key..."
                      helperText={`Get your API key from ${provider.name} Developer Dashboard`}
                    />

                    <div className="pt-4 flex gap-2">
                      <Button
                        onClick={() => handleSave(provider.type)}
                        className="bg-cyan-600 hover:bg-cyan-500 text-white"
                      >
                        Save Configuration
                      </Button>
                    </div>
                  </div>
                </Card>

                <Card className="bg-slate-800/50 border-slate-700/50 p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Test Connection</h3>
                  <ConnectionTest
                    onTest={() => handleTestConnection(provider.type)}
                  />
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
                        {currentIntegration?.isEnabled ? (
                          <span className="text-green-400">✓ Connected</span>
                        ) : (
                          <span className="text-amber-400">⚠ Not Connected</span>
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Last Updated</p>
                      <p className="text-sm text-slate-300">
                        {currentIntegration?.updatedAt
                          ? new Date(currentIntegration.updatedAt).toLocaleDateString()
                          : 'Never'}
                      </p>
                    </div>
                  </div>
                </Card>

                <WebhookConfig
                  webhookUrl={`https://vapehub-924c.pre.dev/api/delivery/webhook?provider=${provider.type}`}
                />
              </div>
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {/* Features */}
      <Card className="bg-cyan-500/10 border-cyan-500/30 p-6">
        <h3 className="text-lg font-semibold text-cyan-300 mb-4">Features</h3>
        <ul className="space-y-2 text-sm text-cyan-200/80 list-disc list-inside">
          <li>Real-time delivery quotes and estimates</li>
          <li>Automated delivery assignment and routing</li>
          <li>Live tracking and driver updates</li>
          <li>Delivery proof and signatures</li>
          <li>Webhook notifications for status changes</li>
          <li>Delivery partner dashboard integration</li>
        </ul>
      </Card>
    </div>
  );
}
