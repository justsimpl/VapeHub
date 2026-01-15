import type { Route } from './+types/delivery';
import { callTrpc } from '~/utils/trpc.server';
import { MetricsCard } from '~/components/delivery/MetricsCard';
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card';
import { Truck, Clock, Zap, Star, DollarSign, TrendingUp, Package } from 'lucide-react';

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const metrics = await caller.deliveryPartner.getMetrics();
  return { metrics };
}

export default function DeliveryOverview({ loaderData }: Route.ComponentProps) {
  const { metrics } = loaderData;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Delivery Metrics Overview</h1>
        <p className="text-slate-400">Track your delivery performance and earnings at a glance</p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <MetricsCard
          icon={Truck}
          label="Total Deliveries"
          value={metrics.totalDeliveries}
          subtext="All-time deliveries completed"
        />

        <MetricsCard
          icon={Zap}
          label="Completed Today"
          value={metrics.completedToday}
          subtext={`${metrics.completedToday} deliveries done`}
          trend={metrics.completedToday > 0 ? 'up' : 'neutral'}
        />

        <MetricsCard
          icon={Package}
          label="Active Now"
          value={metrics.activeNow}
          subtext={`${metrics.activeNow} in progress`}
        />

        <MetricsCard
          icon={Star}
          label="Your Rating"
          value={metrics.rating.toFixed(1)}
          subtext="Average customer rating"
        />

        <MetricsCard
          icon={DollarSign}
          label="Total Earnings"
          value={`$${metrics.totalEarnings.toFixed(2)}`}
          subtext="Lifetime earnings"
        />

        <MetricsCard
          icon={TrendingUp}
          label="Today's Earnings"
          value={`$${metrics.todayEarnings.toFixed(2)}`}
          subtext="Earned so far today"
          trend={metrics.todayEarnings > 0 ? 'up' : 'neutral'}
        />
      </div>

      {/* Quick Summary */}
      <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur">
        <CardHeader>
          <CardTitle className="text-white">Quick Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <p className="text-sm text-slate-400">Today's Performance</p>
              <p className="text-2xl font-bold text-cyan-400">
                {metrics.completedToday}/{metrics.activeNow + metrics.completedToday}
              </p>
              <p className="text-xs text-slate-500">
                {metrics.completedToday} completed, {metrics.activeNow} active
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-sm text-slate-400">Average Per Delivery</p>
              <p className="text-2xl font-bold text-emerald-400">
                ${metrics.totalDeliveries > 0 ? (metrics.totalEarnings / metrics.totalDeliveries).toFixed(2) : '0.00'}
              </p>
              <p className="text-xs text-slate-500">
                Based on {metrics.totalDeliveries} deliveries
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-sm text-slate-400">Estimated Today</p>
              <p className="text-2xl font-bold text-purple-400">
                ${metrics.todayEarnings.toFixed(2)}
              </p>
              <p className="text-xs text-slate-500">
                {metrics.completedToday} completed
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity Placeholder */}
      <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur">
        <CardHeader>
          <CardTitle className="text-white">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Truck className="w-12 h-12 text-slate-600 mx-auto mb-3 opacity-50" />
            <p className="text-slate-400">No activity yet today</p>
            <p className="text-xs text-slate-500 mt-1">Accept deliveries from the Active tab to get started</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
