import { Card } from '~/components/ui/card';
import { Badge } from '~/components/ui/badge';
import { Button } from '~/components/ui/button';
import { CheckCircle2, AlertCircle, Clock, RefreshCw } from 'lucide-react';

interface IntegrationCardProps {
  name: string;
  description?: string;
  isEnabled: boolean;
  isConfigured: boolean;
  lastSyncAt?: string;
  lastConnectedAt?: string;
  lastErrorMessage?: string;
  onConfigure: () => void;
  onTest: () => void;
  onSettings?: () => void;
}

export function IntegrationCard({
  name,
  description,
  isEnabled,
  isConfigured,
  lastSyncAt,
  lastConnectedAt,
  lastErrorMessage,
  onConfigure,
  onTest,
  onSettings,
}: IntegrationCardProps) {
  const getStatusBadge = () => {
    if (lastErrorMessage) {
      return (
        <Badge variant="outline" className="bg-red-500/10 text-red-400 border-red-500/30">
          <AlertCircle className="w-3 h-3 mr-1" />
          Error
        </Badge>
      );
    }

    if (!isConfigured) {
      return (
        <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/30">
          <Clock className="w-3 h-3 mr-1" />
          Not Configured
        </Badge>
      );
    }

    if (isEnabled) {
      return (
        <Badge variant="outline" className="bg-green-500/10 text-green-400 border-green-500/30">
          <CheckCircle2 className="w-3 h-3 mr-1" />
          Connected
        </Badge>
      );
    }

    return (
      <Badge variant="outline" className="bg-slate-500/10 text-slate-400 border-slate-500/30">
        <Clock className="w-3 h-3 mr-1" />
        Disabled
      </Badge>
    );
  };

  const formatDate = (date: string | undefined) => {
    if (!date) return 'Never';
    return new Date(date).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Card className="bg-slate-800/50 border-slate-700/50 p-6 hover:border-slate-700 transition-colors">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white">{name}</h3>
            {description && <p className="text-sm text-slate-400 mt-1">{description}</p>}
          </div>
          {getStatusBadge()}
        </div>

        {/* Meta Info */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          {lastConnectedAt && (
            <div>
              <p className="text-slate-500">Last Connected</p>
              <p className="text-slate-300">{formatDate(lastConnectedAt)}</p>
            </div>
          )}
          {lastSyncAt && (
            <div>
              <p className="text-slate-500">Last Sync</p>
              <p className="text-slate-300">{formatDate(lastSyncAt)}</p>
            </div>
          )}
        </div>

        {/* Error Message */}
        {lastErrorMessage && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
            <p className="text-sm text-red-300">
              <strong>Error:</strong> {lastErrorMessage}
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          {!isConfigured ? (
            <Button
              onClick={onConfigure}
              className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white"
            >
              Configure
            </Button>
          ) : (
            <>
              <Button
                onClick={onTest}
                variant="outline"
                className="flex-1 border-slate-600 hover:bg-slate-700"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Test Connection
              </Button>
              {onSettings && (
                <Button
                  onClick={onSettings}
                  variant="outline"
                  className="flex-1 border-slate-600 hover:bg-slate-700"
                >
                  Settings
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </Card>
  );
}
