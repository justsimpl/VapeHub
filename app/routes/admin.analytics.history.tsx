import type { MetaFunction } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/admin.analytics.history';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { ActivityHistoryTable } from '~/components/admin/analytics/ActivityHistoryTable';
import { ActivityFilters, type FilterValues } from '~/components/admin/analytics/ActivityFilters';
import { ACTIVITY_ACTIONS } from '~/db/schema/activity-logs';

export const meta: MetaFunction = () => {
  return [
    { title: 'Activity History - VapeHub Admin' },
    { name: 'description', content: 'View and filter activity history' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user || user.role !== 'admin') {
    return redirect('/login');
  }

  // Get initial activity history
  const historyData = await caller.admin.getFilteredActivityHistory({ page: 1 });

  return { historyData };
}

export default function ActivityHistoryPage({ loaderData }: Route.ComponentProps) {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<FilterValues>({});
  const [activities, setActivities] = useState(loaderData.historyData.activities);
  const [total, setTotal] = useState(loaderData.historyData.total);
  const [totalPages, setTotalPages] = useState(loaderData.historyData.totalPages);
  const [isLoading, setIsLoading] = useState(false);

  const handleFilterChange = async (newFilters: FilterValues) => {
    setFilters(newFilters);
    setPage(1);
    setIsLoading(true);

    try {
      // In a real app, would call trpc here
      // For now, just reset
      setIsLoading(false);
    } catch (error) {
      console.error('Filter error:', error);
      setIsLoading(false);
    }
  };

  const handlePageChange = async (newPage: number) => {
    setPage(newPage);
    setIsLoading(true);

    try {
      // In a real app, would refetch with page
      setIsLoading(false);
    } catch (error) {
      console.error('Page change error:', error);
      setIsLoading(false);
    }
  };

  const actionTypes = Object.values(ACTIVITY_ACTIONS);

  return (
    <div className="space-y-6">
      {/* Filters */}
      <ActivityFilters onFilterChange={handleFilterChange} actionTypes={actionTypes} />

      {/* Activity History Table */}
      <ActivityHistoryTable
        activities={activities}
        total={total}
        page={page}
        limit={20}
        totalPages={totalPages}
        onPageChange={handlePageChange}
        isLoading={isLoading}
      />
    </div>
  );
}
