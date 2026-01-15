import type { MetaFunction } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/admin.integrations.messaging';
import { callTrpc } from '~/utils/trpc.server';
import { Card } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { ApiKeyInput } from '~/components/admin/integrations/ApiKeyInput';
import { ConnectionTest } from '~/components/admin/integrations/ConnectionTest';
import { Checkbox } from '~/components/ui/checkbox';
import { Label } from '~/components/ui/label';

export const meta: MetaFunction = () => {
  return [
    { title: 'Support Messaging - VapeHub Admin' },
    { name: 'description', content: 'Configure customer support messaging' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user || user.role !== 'admin') {
    throw new Error('Unauthorized');
  }

  const integrations = await caller.integrations.getIntegrations({ type: 'kommunicate' });
  return { integrations };
}

export default function MessagingPage({ loaderData }: Route.ComponentProps) {
  const { integrations } = loaderData;
  const komIntegration = integrations[0];
  const [appId, setAppId] = useState(komIntegration?.apiKey || '');
  const [settings, setSettings] = useState({
    widgetTitle: 'Customer Support',
    chatHistory: true,
    audioNotifications: true,
    desktopNotifications: false,
    agentAvailability: true,
  });

  const handleTestConnection = async () => {
    return await fetch('/api/trpc/integrations.testConnection', {
      method: 'POST',
      body: JSON.stringify({
        type: 'kommunicate',
        apiKey: appId,
      }),
    }).then((r) => r.json());
  };

  const handleSave = async () => {
    if (!komIntegration) return;

    const response = await fetch('/api/trpc/integrations.updateIntegration', {
      method: 'POST',
      body: JSON.stringify({
        integrationId: komIntegration.id,
        apiKey: appId,
        config: settings,
        isEnabled: true,
      }),
    });

    if (response.ok) {
      window.location.reload();
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-white">Support Messaging</h2>
        <p className="text-slate-400 mt-2">Configure customer chat and messaging with Kommunicate</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Configuration Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Kommunicate Setup</h3>
            <div className="space-y-4">
              <ApiKeyInput
                label="Kommunicate App ID"
                value={appId}
                onChange={setAppId}
                placeholder="Your app ID..."
                helperText="Get your App ID from Kommunicate Dashboard → Settings → Integration"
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

          {/* Widget Settings */}
          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Widget Settings</h3>
            <div className="space-y-4">
              <div>
                <Label className="text-slate-200">Widget Title</Label>
                <input
                  type="text"
                  value={settings.widgetTitle}
                  onChange={(e) =>
                    setSettings({ ...settings, widgetTitle: e.target.value })
                  }
                  className="w-full mt-2 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="chat-history"
                    checked={settings.chatHistory}
                    onCheckedChange={(v) =>
                      setSettings({ ...settings, chatHistory: v as boolean })
                    }
                  />
                  <Label htmlFor="chat-history" className="text-slate-200 cursor-pointer">Chat History</Label>
                </div>

                <div className="flex items-center gap-2">
                  <Checkbox
                    id="audio-notif"
                    checked={settings.audioNotifications}
                    onCheckedChange={(v) =>
                      setSettings({ ...settings, audioNotifications: v as boolean })
                    }
                  />
                  <Label htmlFor="audio-notif" className="text-slate-200 cursor-pointer">Audio Notifications</Label>
                </div>

                <div className="flex items-center gap-2">
                  <Checkbox
                    id="desktop-notif"
                    checked={settings.desktopNotifications}
                    onCheckedChange={(v) =>
                      setSettings({ ...settings, desktopNotifications: v as boolean })
                    }
                  />
                  <Label htmlFor="desktop-notif" className="text-slate-200 cursor-pointer">Desktop Notifications</Label>
                </div>

                <div className="flex items-center gap-2">
                  <Checkbox
                    id="agent-avail"
                    checked={settings.agentAvailability}
                    onCheckedChange={(v) =>
                      setSettings({ ...settings, agentAvailability: v as boolean })
                    }
                  />
                  <Label htmlFor="agent-avail" className="text-slate-200 cursor-pointer">Show Agent Availability</Label>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Status Info */}
        <div className="space-y-6">
          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Integration Status</h3>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-slate-500">Status</p>
                <p className="text-sm font-medium text-white">
                  {komIntegration?.isEnabled ? (
                    <span className="text-green-400">✓ Connected</span>
                  ) : (
                    <span className="text-amber-400">⚠ Not Connected</span>
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Widget Code</p>
                <code className="text-xs bg-slate-700/50 text-slate-300 p-2 rounded block mt-1 break-all">
                  &lt;script&gt; /* Widget auto-loads */<br /> &lt;/script&gt;
                </code>
              </div>
            </div>
          </Card>

          <Card className="bg-cyan-500/10 border-cyan-500/30 p-4">
            <h4 className="text-sm font-semibold text-cyan-300 mb-2">Quick Tip</h4>
            <p className="text-xs text-cyan-200/80">
              The chat widget automatically appears on your store once you enter your App ID and save.
            </p>
          </Card>
        </div>
      </div>

      {/* Features */}
      <Card className="bg-cyan-500/10 border-cyan-500/30 p-6">
        <h3 className="text-lg font-semibold text-cyan-300 mb-4">Features</h3>
        <ul className="space-y-2 text-sm text-cyan-200/80 list-disc list-inside">
          <li>Real-time chat widget on your website</li>
          <li>Agent assignment and routing</li>
          <li>Chat history and transcripts</li>
          <li>File and image sharing</li>
          <li>Pre-chat forms for customer information</li>
          <li>Mobile responsive design</li>
          <li>Customizable branding and colors</li>
        </ul>
      </Card>
    </div>
  );
}
