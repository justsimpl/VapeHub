import { ChevronRight, ChevronLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '~/components/ui/card';
import { Button } from '~/components/ui/button';

interface ActivityRecord {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null | undefined;
  metadata?: any;
  timestamp: Date;
  userName: string;
  userEmail?: string;
  ipAddress: string | null | undefined;
}

interface ActivityHistoryTableProps {
  activities: ActivityRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  isLoading?: boolean;
}

export function ActivityHistoryTable({
  activities,
  total,
  page,
  limit,
  totalPages,
  onPageChange,
  isLoading = false,
}: ActivityHistoryTableProps) {
  const formatTime = (date: Date) => {
    return new Date(date).toLocaleString();
  };

  if (isLoading) {
    return (
      <Card className="bg-slate-800/50 border-slate-700/50">
        <CardContent className="pt-8">
          <div className="text-center text-slate-400">Loading activity history...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-slate-800/50 border-slate-700/50">
      <CardHeader>
        <CardTitle className="text-white">Activity History</CardTitle>
        <CardDescription className="text-slate-400">
          Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total.toLocaleString()} activities
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700 text-slate-300">
                      <th className="px-4 py-3 text-left font-medium">Timestamp</th>
                      <th className="px-4 py-3 text-left font-medium">User</th>
                      <th className="px-4 py-3 text-left font-medium">Action</th>
                      <th className="px-4 py-3 text-left font-medium">Entity</th>
                      <th className="px-4 py-3 text-left font-medium">IP Address</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activities.map((activity) => (
                      <tr
                        key={activity.id}
                        className="border-b border-slate-700/50 hover:bg-slate-700/20 transition-colors"
                      >
                        <td className="px-4 py-3 text-slate-300 text-xs whitespace-nowrap">
                          {formatTime(activity.timestamp)}
                        </td>
                        <td className="px-4 py-3 text-slate-300">
                          <div className="font-medium">{activity.userName}</div>
                          {activity.userEmail && <div className="text-xs text-slate-500">{activity.userEmail}</div>}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-cyan-500/20 text-cyan-300">
                            {activity.action.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-400">
                          <div className="text-xs">
                            <span className="text-slate-500">{activity.entityType}</span>
                            {activity.entityId && <div className="text-slate-600 truncate">{activity.entityId}</div>}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-500 text-xs font-mono">{activity.ipAddress || 'N/A'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between pt-4">
                <div className="text-sm text-slate-400">
                  Page {page} of {totalPages}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => onPageChange(page - 1)}
                    className="border-slate-600 text-slate-300 hover:bg-slate-700/50 disabled:opacity-50"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => onPageChange(page + 1)}
                    className="border-slate-600 text-slate-300 hover:bg-slate-700/50 disabled:opacity-50"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-slate-400">No activities found</div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
