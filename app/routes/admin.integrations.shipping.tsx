import type { MetaFunction } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/admin.integrations.shipping';
import { callTrpc } from '~/utils/trpc.server';
import { Card } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { Badge } from '~/components/ui/badge';
import { ApiKeyInput } from '~/components/admin/integrations/ApiKeyInput';
import { ConnectionTest } from '~/components/admin/integrations/ConnectionTest';
import { WebhookConfig } from '~/components/admin/integrations/WebhookConfig';

export const meta: MetaFunction = () => {
  return [
    { title: 'Shipping Integrations - VapeHub Admin' },
    { name: 'description', content: 'Configure shipping carriers' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user || user.role !== 'admin') {
    throw new Error('Unauthorized');
  }

  const integrations = await caller.integrations.getIntegrations({ type: 'shipengine' });
  return { integrations };
}

export default function ShippingPage({ loaderData }: Route.ComponentProps) {
  const { integrations } = loaderData;
  const shipengineIntegration = integrations[0];
  const [apiKey, setApiKey] = useState(shipengineIntegration?.apiKey || '');

  const handleTestConnection = async () => {
    return await fetch('/api/trpc/integrations.testConnection', {
      method: 'POST',
      body: JSON.stringify({
        type: 'shipengine',
        apiKey,
      }),
    }).then((r) => r.json());
  };

  const handleSave = async () => {
    if (!shipengineIntegration) return;

    const response = await fetch('/api/trpc/integrations.updateIntegration', {
      method: 'POST',
      body: JSON.stringify({
        integrationId: shipengineIntegration.id,
        apiKey,
        isEnabled: true,
      }),
    });

    if (response.ok) {
      window.location.reload();
    }
  };

  const carriers = [
    { code: 'usps', name: 'USPS', icon: '📫' },
    { code: 'ups', name: 'UPS', icon: '🔶' },
    { code: 'fedex', name: 'FedEx', icon: '📦' },
    { code: 'dhl', name: 'DHL', icon: '🌍' },
    { code: 'ontrac', name: 'OnTrac', icon: '🚚' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-white">ShipEngine Integration</h2>
        <p className="text-slate-400 mt-2">Configure multi-carrier shipping with ShipEngine</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Configuration Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">ShipEngine Setup</h3>
            <div className="space-y-4">
              <ApiKeyInput
                label="ShipEngine API Key"
                value={apiKey}
                onChange={setApiKey}
                placeholder="se_..."
                helperText="Your ShipEngine API key. Get it from Settings → API Keys in ShipEngine Dashboard"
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

          {/* Available Carriers */}
          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Supported Carriers</h3>
            <div className="grid grid-cols-2 gap-3">
              {carriers.map((carrier) => (
                <div
                  key={carrier.code}
                  className="bg-slate-700/50 border border-slate-600/50 rounded-lg p-3 flex items-center gap-3"
                >
                  <span className="text-2xl">{carrier.icon}</span>
                  <div>
                    <p className="font-medium text-white text-sm">{carrier.name}</p>
                    <p className="text-xs text-slate-400">{carrier.code}</p>
                  </div>
                </div>
              ))}
            </div>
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
                  {shipengineIntegration?.isEnabled ? (
                    <span className="text-green-400">✓ Connected</span>
                  ) : (
                    <span className="text-amber-400">⚠ Not Connected</span>
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Last Updated</p>
                <p className="text-sm text-slate-300">
                  {shipengineIntegration?.updatedAt
                    ? new Date(shipengineIntegration.updatedAt).toLocaleDateString()
                    : 'Never'}
                </p>
              </div>
            </div>
          </Card>

          <WebhookConfig
            webhookUrl="https://vapehub-924c.pre.dev/api/shipengine/webhook"
          />
        </div>
      </div>

      {/* Features */}
      <Card className="bg-cyan-500/10 border-cyan-500/30 p-6">
        <h3 className="text-lg font-semibold text-cyan-300 mb-4">Features</h3>
        <ul className="space-y-2 text-sm text-cyan-200/80 list-disc list-inside">
          <li>Real-time shipping rate calculation</li>
          <li>Multi-carrier support (USPS, UPS, FedEx, DHL, OnTrac)</li>
          <li>Automatic label generation and printing</li>
          <li>Tracking number management</li>
          <li>Webhook notifications for shipment updates</li>
          <li>Address validation and verification</li>
        </ul>
      </Card>
    </div>
  );
}
