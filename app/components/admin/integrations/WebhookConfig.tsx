import { Card } from '~/components/ui/card';
import { Badge } from '~/components/ui/badge';
import { Button } from '~/components/ui/button';
import { Copy, Check } from 'lucide-react';
import { useState } from 'react';

interface WebhookConfigProps {
  webhookUrl: string;
  lastDeliveryStatus?: 'success' | 'failed' | 'pending';
  lastDeliveryTime?: string;
  failureCount?: number;
  successCount?: number;
}

export function WebhookConfig({
  webhookUrl,
  lastDeliveryStatus,
  lastDeliveryTime,
  failureCount = 0,
  successCount = 0,
}: WebhookConfigProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      console.error('Failed to copy webhook URL');
    }
  };

  const getStatusColor = () => {
    switch (lastDeliveryStatus) {
      case 'success':
        return 'bg-green-500/10 text-green-400 border-green-500/30';
      case 'failed':
        return 'bg-red-500/10 text-red-400 border-red-500/30';
      default:
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    }
  };

  return (
    <Card className="bg-slate-800/50 border-slate-700/50 p-6 space-y-4">
      <div>
        <h3 className="text-lg font-semibold text-white mb-3">Webhook Configuration</h3>
        <p className="text-sm text-slate-400 mb-4">
          Configure your integration to send events to this URL
        </p>
      </div>

      {/* Webhook URL */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-200">Webhook URL</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={webhookUrl}
            readOnly
            className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-300 text-sm font-mono"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyUrl}
            className="border-slate-600 hover:bg-slate-700"
          >
            {copied ? (
              <Check className="w-4 h-4 text-green-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </Button>
        </div>
        <p className="text-xs text-slate-500">
          Copy this URL and add it to your integration provider's webhook settings
        </p>
      </div>

      {/* Status and Statistics */}
      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-700">
        {/* Last Delivery Status */}
        <div>
          <p className="text-xs text-slate-500 mb-2">Last Delivery Status</p>
          {lastDeliveryStatus ? (
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className={getStatusColor()}
              >
                {lastDeliveryStatus.charAt(0).toUpperCase() + lastDeliveryStatus.slice(1)}
              </Badge>
              {lastDeliveryTime && (
                <span className="text-xs text-slate-400">
                  {new Date(lastDeliveryTime).toRelativeTime?.() || lastDeliveryTime}
                </span>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-400">No deliveries yet</p>
          )}
        </div>

        {/* Delivery Count */}
        <div>
          <p className="text-xs text-slate-500 mb-2">Deliveries</p>
          <div className="flex gap-3">
            <div>
              <p className="text-sm font-semibold text-green-400">{successCount}</p>
              <p className="text-xs text-slate-400">Successful</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-red-400">{failureCount}</p>
              <p className="text-xs text-slate-400">Failed</p>
            </div>
          </div>
        </div>
      </div>

      {/* Instructions */}
      <div className="bg-slate-900/50 border border-slate-700/50 rounded-lg p-4 text-sm">
        <h4 className="font-medium text-slate-200 mb-2">Setup Instructions:</h4>
        <ol className="text-slate-400 space-y-1 list-decimal list-inside">
          <li>Copy the webhook URL above</li>
          <li>Go to your integration provider's settings</li>
          <li>Paste the URL in the webhooks section</li>
          <li>Save and test the connection</li>
        </ol>
      </div>
    </Card>
  );
}
