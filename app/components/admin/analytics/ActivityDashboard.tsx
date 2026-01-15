import { Activity, Users, TrendingUp, Clock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';

interface ActivityDashboardProps {
  totalActions: number;
  uniqueUsers: number;
  actionBreakdown: Record<string, number>;
  last7DaysCount: number;
}

export function ActivityDashboard({
  totalActions,
  uniqueUsers,
  actionBreakdown,
  last7DaysCount,
}: ActivityDashboardProps) {
  const sortedActions = Object.entries(actionBreakdown)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8);

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-800/50 border-slate-700/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-200 flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              Total Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">{totalActions.toLocaleString()}</div>
            <p className="text-xs text-slate-400 mt-1">All time</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-200 flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-400" />
              Active Users
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">{uniqueUsers.toLocaleString()}</div>
            <p className="text-xs text-slate-400 mt-1">Unique users</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-200 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-pink-400" />
              Last 7 Days
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">{last7DaysCount.toLocaleString()}</div>
            <p className="text-xs text-slate-400 mt-1">Recent activity</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-200 flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-400" />
              Avg Actions/User
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">
              {uniqueUsers > 0 ? (totalActions / uniqueUsers).toFixed(1) : '0'}
            </div>
            <p className="text-xs text-slate-400 mt-1">Per unique user</p>
          </CardContent>
        </Card>
      </div>

      {/* Action Type Breakdown */}
      <Card className="bg-slate-800/50 border-slate-700/50">
        <CardHeader>
          <CardTitle className="text-lg text-white">Action Breakdown</CardTitle>
          <CardDescription className="text-slate-400">Top actions by frequency</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {sortedActions.map(([action, count]) => {
              const percentage = totalActions > 0 ? (count / totalActions) * 100 : 0;
              return (
                <div key={action}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-slate-300 capitalize">{action.replace(/_/g, ' ')}</span>
                    <span className="text-sm font-medium text-slate-200">{count.toLocaleString()}</span>
                  </div>
                  <div className="w-full bg-slate-700/30 rounded-full h-2">
                    <div
                      className="bg-gradient-to-r from-cyan-500 to-purple-500 h-2 rounded-full"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
