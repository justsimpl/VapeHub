import type { MetaFunction } from 'react-router';
import type { Route } from './+types/admin.integrations._index';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { Card } from '~/components/ui/card';
import { Badge } from '~/components/ui/badge';
import { CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import { IntegrationCard } from '~/components/admin/integrations/IntegrationCard';

export const meta: MetaFunction = () => {
  return [
    { title: 'Integrations Overview - VapeHub Admin' },
    { name: 'description', content: 'Integration status and overview' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user) {
    return redirect('/login');
  }

  if (user.role !== 'admin') {
    return redirect('/');
  }

  const integrations = await caller.integrations.getIntegrations({});

  return { user, integrations };
}

export default function IntegrationsOverview({ loaderData }: Route.ComponentProps) {
  const { integrations } = loaderData;

  const integrationsByType = {
    stripe: integrations.find((i) => i.type === 'stripe'),
    shipengine: integrations.find((i) => i.type === 'shipengine'),
    uber: integrations.find((i) => i.type === 'uber'),
    lyft: integrations.find((i) => i.type === 'lyft'),
    doordash: integrations.find((i) => i.type === 'doordash'),
    kommunicate: integrations.find((i) => i.type === 'kommunicate'),
  };

  const getStatusSummary = () => {
    const configured = integrations.filter((i) => i.isConfigured).length;
    const connected = integrations.filter((i) => i.isEnabled).length;
    const hasErrors = integrations.filter((i) => i.lastErrorMessage).length;

    return { configured, connected, hasErrors };
  };

  const summary = getStatusSummary();

  const getStatusIcon = (isEnabled: boolean, isConfigured: boolean) => {
    if (!isConfigured) return <Clock className="w-5 h-5 text-amber-400" />;
    if (isEnabled) return <CheckCircle2 className="w-5 h-5 text-green-400" />;
    return <AlertCircle className="w-5 h-5 text-slate-400" />;
  };

  return (
    <div className="space-y-8">
      {/* Status Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-slate-800/50 border-slate-700/50 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Configured</p>
              <p className="text-3xl font-bold text-white mt-2">{summary.configured}</p>
              <p className="text-xs text-slate-500 mt-1">of {integrations.length} integrations</p>
            </div>
            <CheckCircle2 className="w-12 h-12 text-green-500/20" />
          </div>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Connected</p>
              <p className="text-3xl font-bold text-white mt-2">{summary.connected}</p>
              <p className="text-xs text-slate-500 mt-1">active integrations</p>
            </div>
            <CheckCircle2 className="w-12 h-12 text-cyan-500/20" />
          </div>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Issues</p>
              <p className="text-3xl font-bold text-white mt-2">{summary.hasErrors}</p>
              <p className="text-xs text-slate-500 mt-1">requiring attention</p>
            </div>
            <AlertCircle className="w-12 h-12 text-red-500/20" />
          </div>
        </Card>
      </div>

      {/* Integration Status Grid */}
      <div>
        <h2 className="text-xl font-semibold text-white mb-4">Integration Status</h2>
        <div className="space-y-4">
          {integrations.length === 0 ? (
            <Card className="bg-slate-800/50 border-slate-700/50 p-6 text-center">
              <p className="text-slate-400">No integrations found. Create one to get started.</p>
            </Card>
          ) : (
            <div className="grid gap-3">
              {integrations.map((integration) => (
                <Card
                  key={integration.id}
                  className="bg-slate-800/50 border-slate-700/50 p-4 hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1">
                      {getStatusIcon(integration.isEnabled, integration.isConfigured)}
                      <div className="flex-1">
                        <h3 className="font-medium text-white">{integration.name}</h3>
                        <p className="text-sm text-slate-400">{integration.type}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {integration.lastErrorMessage && (
                        <Badge variant="outline" className="bg-red-500/10 text-red-400 border-red-500/30">
                          Error
                        </Badge>
                      )}
                      {integration.isEnabled && !integration.lastErrorMessage && (
                        <Badge variant="outline" className="bg-green-500/10 text-green-400 border-green-500/30">
                          Connected
                        </Badge>
                      )}
                      {!integration.isConfigured && (
                        <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/30">
                          Setup Required
                        </Badge>
                      )}
                      {integration.isConfigured && !integration.isEnabled && (
                        <Badge variant="outline" className="bg-slate-500/10 text-slate-400 border-slate-500/30">
                          Disabled
                        </Badge>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Setup Guide */}
      <Card className="bg-cyan-500/10 border-cyan-500/30 p-6">
        <h3 className="text-lg font-semibold text-cyan-300 mb-4">Getting Started</h3>
        <ol className="space-y-2 text-sm text-cyan-200/80 list-decimal list-inside">
          <li>Visit each integration section to configure your API credentials</li>
          <li>Test the connection to ensure credentials are valid</li>
          <li>Enable integrations you want to use</li>
          <li>Configure webhooks if required by the integration</li>
          <li>Monitor webhook delivery status in the webhook logs</li>
        </ol>
      </Card>
    </div>
  );
}
