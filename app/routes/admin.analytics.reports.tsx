import type { MetaFunction } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/admin.analytics.reports';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { ReportGenerator, type ReportOptions } from '~/components/admin/analytics/ReportGenerator';
import { trpc } from '~/utils/trpc';
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card';
import { FileText, CheckCircle, AlertCircle } from 'lucide-react';

export const meta: MetaFunction = () => {
  return [
    { title: 'Generate Reports - VapeHub Admin' },
    { name: 'description', content: 'Generate and download analytics reports' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user || user.role !== 'admin') {
    return redirect('/login');
  }

  return { user };
}

export default function ReportsPage({ loaderData }: Route.ComponentProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [lastReport, setLastReport] = useState<{
    type: string;
    timestamp: Date;
    rowCount: number;
  } | null>(null);

  const handleGenerateReport = async (options: ReportOptions) => {
    setIsLoading(true);
    try {
      // In a real app would call: const result = await trpc.admin.generateActivityReport.query(options);
      // For now, simulate the response

      const result = {
        csvData: [],
        reportType: options.reportType,
      };

      setLastReport({
        type: options.reportType,
        timestamp: new Date(),
        rowCount: result.csvData.length || 0,
      });

      return result;
    } catch (error) {
      console.error('Report generation error:', error);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Info Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-slate-800/50 border-slate-700/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-200 flex items-center gap-2">
              <FileText className="w-4 h-4 text-cyan-400" />
              Available Reports
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">3</div>
            <p className="text-xs text-slate-400 mt-1">Activity, Sales, Products</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-200 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              Export Format
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">CSV</div>
            <p className="text-xs text-slate-400 mt-1">Spreadsheet compatible</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-blue-400" />
              Last Report
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold text-white">
              {lastReport ? lastReport.type.charAt(0).toUpperCase() + lastReport.type.slice(1) : 'None'}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {lastReport ? new Date(lastReport.timestamp).toLocaleDateString() : 'No reports generated'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Report Generator */}
      <ReportGenerator onGenerateReport={handleGenerateReport} isLoading={isLoading} />

      {/* Usage Info */}
      <Card className="bg-slate-700/20 border-slate-600/50">
        <CardHeader>
          <CardTitle className="text-base text-white">Report Types</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <h4 className="font-medium text-slate-200 text-sm">Activity Log Report</h4>
            <p className="text-xs text-slate-400 mt-1">
              Complete record of all user actions, including timestamps, action types, entities affected, and user information.
            </p>
          </div>
          <div>
            <h4 className="font-medium text-slate-200 text-sm">Sales Report</h4>
            <p className="text-xs text-slate-400 mt-1">
              Detailed sales data including order information, customer details, status, fulfillment type, and payment method.
            </p>
          </div>
          <div>
            <h4 className="font-medium text-slate-200 text-sm">Product Report</h4>
            <p className="text-xs text-slate-400 mt-1">
              Product performance metrics with views, sales count, revenue, inventory levels, and conversion rates.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
