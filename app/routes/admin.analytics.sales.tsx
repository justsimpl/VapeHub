import type { MetaFunction } from 'react-router';
import { Suspense, lazy } from 'react';
import type { Route } from './+types/admin.analytics.sales';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';

const SalesAnalyticsChart = lazy(async () => {
  const m = await import('~/components/admin/analytics/SalesAnalyticsChart.client');
  return { default: m.SalesAnalyticsChart };
});

export const meta: MetaFunction = () => {
  return [
    { title: 'Sales Analytics - VapeHub Admin' },
    { name: 'description', content: 'View sales and revenue analytics' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user || user.role !== 'admin') {
    return redirect('/login');
  }

  const analyticsData = await caller.admin.getSalesAnalytics({});

  return { analyticsData };
}

export default function SalesAnalyticsPage({ loaderData }: Route.ComponentProps) {
  return (
    <Suspense
      fallback={
        <div className="text-center py-8 text-slate-400">Loading sales analytics...</div>
      }
    >
      <SalesAnalyticsChart {...loaderData.analyticsData} />
    </Suspense>
  );
}
