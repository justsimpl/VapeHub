import type { MetaFunction } from 'react-router';
import type { Route } from './+types/admin._index';
import { callTrpc } from '~/utils/trpc.server';
import { MetricCard } from '~/components/admin/MetricCard';
import { RevenueChart } from '~/components/admin/RevenueChart';
import { QuickActionsPanel } from '~/components/admin/QuickActionsPanel';
import { LowStockAlerts } from '~/components/admin/LowStockAlerts';
import { UserActivitySummary } from '~/components/admin/UserActivitySummary';
import { DollarSign, Package, Users, TrendingUp } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Card } from '~/components/ui/card';

const RecentActivityFeed = lazy(() =>
  import('~/components/admin/RecentActivityFeed.client').then(m => ({
    default: m.RecentActivityFeed
  }))
);

export const meta: MetaFunction = () => {
  return [
    { title: 'Dashboard - VapeHub Admin' },
    { name: 'description', content: 'Admin dashboard overview' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);

  // Fetch all dashboard data
  const [stats, revenueData, lowStockProducts, recentActivity, userActivitySummary] =
    await Promise.all([
      caller.admin.getDashboardStats(),
      caller.admin.getRevenueAnalytics(),
      caller.admin.getLowStockProducts({ threshold: 10, limit: 20 }),
      caller.admin.getRecentActivity({ limit: 20 }),
      caller.admin.getUserActivitySummary(),
    ]);

  return {
    stats,
    revenueData,
    lowStockProducts,
    recentActivity,
    userActivitySummary,
  };
}

export default function AdminDashboard({ loaderData }: Route.ComponentProps) {
  const { stats, revenueData, lowStockProducts, recentActivity, userActivitySummary } =
    loaderData;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 mt-2">Welcome back to VapeHub Admin</p>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Revenue"
          value={`$${stats.totalRevenue.toFixed(2)}`}
          description="All time"
          icon={<DollarSign className="w-6 h-6" />}
          iconBgColor="bg-emerald-500/10"
          iconColor="text-emerald-500"
        />
        <MetricCard
          title="Total Orders"
          value={stats.totalOrders}
          description="all orders"
          icon={<Package className="w-6 h-6" />}
          iconBgColor="bg-blue-500/10"
          iconColor="text-blue-500"
        />
        <MetricCard
          title="Total Customers"
          value={stats.totalCustomers}
          description="registered users"
          icon={<Users className="w-6 h-6" />}
          iconBgColor="bg-purple-500/10"
          iconColor="text-purple-500"
        />
        <MetricCard
          title="Today's Revenue"
          value={`$${stats.revenueToday.toFixed(2)}`}
          description={`${stats.ordersToday} orders`}
          icon={<TrendingUp className="w-6 h-6" />}
          iconBgColor="bg-cyan-500/10"
          iconColor="text-cyan-500"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart - Takes 2 columns */}
        <div className="lg:col-span-2">
          <RevenueChart data={revenueData} />
        </div>

        {/* Quick Actions - Takes 1 column */}
        <QuickActionsPanel />
      </div>

      {/* Secondary Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity - Takes 2 columns */}
        <div className="lg:col-span-2">
          <Suspense fallback={<Card className="bg-slate-800/50 border-slate-700/50 p-6 h-[400px] flex items-center justify-center"><p className="text-slate-400">Loading activity...</p></Card>}>
            <RecentActivityFeed activities={recentActivity} />
          </Suspense>
        </div>

        {/* User Activity Summary - Takes 1 column */}
        <UserActivitySummary stats={userActivitySummary} />
      </div>

      {/* Low Stock Alerts */}
      <LowStockAlerts products={lowStockProducts} />
    </div>
  );
}
