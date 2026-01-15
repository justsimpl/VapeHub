import type { MetaFunction } from 'react-router';
import type { Route } from './+types/admin.analytics._index';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { ActivityDashboard } from '~/components/admin/analytics/ActivityDashboard';

export const meta: MetaFunction = () => {
  return [
    { title: 'Activity Dashboard - VapeHub Admin' },
    { name: 'description', content: 'View activity dashboard and metrics' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user || user.role !== 'admin') {
    return redirect('/login');
  }

  const dashboardData = await caller.admin.getActivityDashboard();

  return { dashboardData };
}

export default function ActivityDashboardPage({ loaderData }: Route.ComponentProps) {
  return (
    <ActivityDashboard
      totalActions={loaderData.dashboardData.totalActions}
      uniqueUsers={loaderData.dashboardData.uniqueUsers}
      actionBreakdown={loaderData.dashboardData.actionBreakdown}
      last7DaysCount={loaderData.dashboardData.last7DaysCount}
    />
  );
}
