/**
 * Admin System Health Dashboard
 * Monitors integration health, database status, and server metrics
 */

import type { MetaFunction } from 'react-router';
import type { Route } from './+types/admin.system-health';
import { redirect } from 'react-router';
import { db } from '~/db/index.server';
import { checkSystemHealth, getOverallStatus } from '~/server/integrations/health.server';
import { callTrpc } from '~/utils/trpc.server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Badge } from '~/components/ui/badge';
import { Button } from '~/components/ui/button';
import { Check, AlertCircle, Wifi, WifiOff, AlertTriangle } from 'lucide-react';
import { useState } from 'react';

export const meta: MetaFunction = () => {
  return [
    { title: 'System Health - VapeHub Admin' },
    { name: 'description', content: 'System health and integration status monitoring' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  // Check authentication
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || user?.role !== 'admin') {
    return redirect('/login');
  }

  // Perform system health check
  const health = await checkSystemHealth(db);
  const overallStatus = getOverallStatus(health);
  const serverUptime = process.uptime();
  const environment = process.env.NODE_ENV || 'development';
  const deploymentUrl = process.env.PREDEV_DEPLOYMENT_URL || 'localhost:3000';

  return {
    health,
    overallStatus,
    serverUptime,
    environment,
    deploymentUrl,
    user
  };
}

function getStatusIcon(status: string) {
  switch (status) {
    case 'healthy':
      return <Check className="w-5 h-5 text-emerald-500" />;
    case 'degraded':
      return <AlertTriangle className="w-5 h-5 text-amber-500" />;
    case 'offline':
      return <WifiOff className="w-5 h-5 text-red-500" />;
    case 'disabled':
      return <AlertCircle className="w-5 h-5 text-slate-400" />;
    default:
      return <Wifi className="w-5 h-5 text-slate-400" />;
  }
}

function getStatusColor(status: string) {
  switch (status) {
    case 'healthy':
      return 'bg-emerald-500/20 text-emerald-700 border-emerald-200';
    case 'degraded':
      return 'bg-amber-500/20 text-amber-700 border-amber-200';
    case 'offline':
      return 'bg-red-500/20 text-red-700 border-red-200';
    case 'disabled':
      return 'bg-slate-500/20 text-slate-600 border-slate-200';
    default:
      return 'bg-slate-500/20 text-slate-600 border-slate-200';
  }
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

interface ServiceHealthCardProps {
  name: string;
  status: string;
  error?: string;
  lastChecked: Date;
}

function ServiceHealthCard({ name, status, error, lastChecked }: ServiceHealthCardProps) {
  const lastCheckedTime = new Date(lastChecked).toLocaleTimeString();

  return (
    <Card className="bg-slate-800/50 border-slate-700/50">
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            {getStatusIcon(status)}
            <div>
              <p className="font-medium text-slate-200">{name}</p>
              {error && <p className="text-sm text-slate-400 mt-1">{error}</p>}
            </div>
          </div>
          <Badge className={`${getStatusColor(status)} border`}>
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </Badge>
        </div>
        <p className="text-xs text-slate-500 mt-3">Checked at {lastCheckedTime}</p>
      </CardContent>
    </Card>
  );
}

export default function SystemHealthPage({ loaderData }: Route.ComponentProps) {
  const { health, overallStatus, serverUptime, environment, deploymentUrl } = loaderData;
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      // Fetch fresh health status
      const response = await fetch('/api/health');
      if (response.ok) {
        // Refresh page to show updated data
        window.location.reload();
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  const getOverallStatusColor = () => {
    switch (overallStatus) {
      case 'healthy':
        return 'border-emerald-500/30 bg-emerald-500/10';
      case 'degraded':
        return 'border-amber-500/30 bg-amber-500/10';
      case 'offline':
        return 'border-red-500/30 bg-red-500/10';
      default:
        return 'border-slate-500/30 bg-slate-500/10';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-slate-100 mb-2">System Health</h1>
            <p className="text-slate-400">Monitor integration status and server health</p>
          </div>
          <Button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="bg-cyan-600 hover:bg-cyan-700"
          >
            {isRefreshing ? 'Checking...' : 'Refresh Status'}
          </Button>
        </div>

        {/* Overall Status */}
        <Card className={`border-2 ${getOverallStatusColor()}`}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {getStatusIcon(overallStatus)}
                <div>
                  <CardTitle className="text-2xl text-slate-100">
                    System Status: <span className="capitalize text-cyan-400">{overallStatus}</span>
                  </CardTitle>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700/50">
              <p className="text-slate-400 text-sm">Environment</p>
              <p className="text-slate-200 font-medium mt-1 capitalize">{environment}</p>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700/50">
              <p className="text-slate-400 text-sm">Server Uptime</p>
              <p className="text-slate-200 font-medium mt-1">{formatUptime(serverUptime)}</p>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700/50">
              <p className="text-slate-400 text-sm">Deployment URL</p>
              <p className="text-slate-200 font-medium mt-1 break-all">{deploymentUrl}</p>
            </div>
          </CardContent>
        </Card>

        {/* Critical Services */}
        <div>
          <h2 className="text-xl font-semibold text-slate-100 mb-4">Critical Services</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ServiceHealthCard
              name="PostgreSQL Database"
              status={health.database.status}
              error={health.database.error}
              lastChecked={health.database.lastChecked}
            />
            <ServiceHealthCard
              name="Stripe Payments"
              status={health.stripe.status}
              error={health.stripe.error}
              lastChecked={health.stripe.lastChecked}
            />
          </div>
        </div>

        {/* Integration Services */}
        <div>
          <h2 className="text-xl font-semibold text-slate-100 mb-4">Integration Services</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <ServiceHealthCard
              name="ShipEngine Shipping"
              status={health.shipengine.status}
              error={health.shipengine.error}
              lastChecked={health.shipengine.lastChecked}
            />
            <ServiceHealthCard
              name="Uber Direct"
              status={health.uber.status}
              error={health.uber.error}
              lastChecked={health.uber.lastChecked}
            />
            <ServiceHealthCard
              name="Cloudinary Images"
              status={health.cloudinary.status}
              error={health.cloudinary.error}
              lastChecked={health.cloudinary.lastChecked}
            />
            <ServiceHealthCard
              name="Kommunicate Chat"
              status={health.kommunicate.status}
              error={health.kommunicate.error}
              lastChecked={health.kommunicate.lastChecked}
            />
          </div>
        </div>

        {/* Status Legend */}
        <Card className="bg-slate-800/50 border-slate-700/50">
          <CardHeader>
            <CardTitle className="text-slate-100">Status Legend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex items-center gap-2">
                <Check className="w-5 h-5 text-emerald-500" />
                <span className="text-slate-300">Healthy</span>
              </div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                <span className="text-slate-300">Degraded</span>
              </div>
              <div className="flex items-center gap-2">
                <WifiOff className="w-5 h-5 text-red-500" />
                <span className="text-slate-300">Offline</span>
              </div>
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-slate-400" />
                <span className="text-slate-300">Disabled</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
