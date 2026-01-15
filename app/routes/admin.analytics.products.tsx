import type { MetaFunction } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/admin.analytics.products';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { ProductPerformanceTable } from '~/components/admin/analytics/ProductPerformanceTable';
import { Card, CardContent } from '~/components/ui/card';

export const meta: MetaFunction = () => {
  return [
    { title: 'Product Performance - VapeHub Admin' },
    { name: 'description', content: 'Monitor product performance metrics' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user || user.role !== 'admin') {
    return redirect('/login');
  }

  const performanceData = await caller.admin.getProductPerformance({ page: 1 });

  return { performanceData };
}

export default function ProductPerformancePage({ loaderData }: Route.ComponentProps) {
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<'views' | 'sales' | 'revenue' | 'conversion'>('revenue');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // In a real app, would use useFetcher to refetch
  // For now, just show the initial data
  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    // Refetch data
  };

  return (
    <div className="space-y-6">
      {/* Summary Info */}
      <Card className="bg-slate-800/50 border-slate-700/50">
        <CardContent className="pt-6">
          <p className="text-sm text-slate-300">
            Product performance metrics show how each product is performing in terms of views, sales, and customer conversion.
            Higher conversion rates indicate products that are converting browsers into buyers effectively.
          </p>
        </CardContent>
      </Card>

      {/* Performance Table */}
      <ProductPerformanceTable
        products={loaderData.performanceData.products}
        total={loaderData.performanceData.total}
        page={loaderData.performanceData.page}
        limit={loaderData.performanceData.limit}
        totalPages={loaderData.performanceData.totalPages}
        onPageChange={handlePageChange}
      />
    </div>
  );
}
