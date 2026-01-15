import type { MetaFunction } from 'react-router';
import { useEffect, useState } from 'react';
import type { Route } from './+types/admin.analytics.activity';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { trpc } from '~/utils/trpc';
import { useAuth } from '~/utils/auth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '~/components/ui/card';
import { Activity, User, Clock } from 'lucide-react';

export const meta: MetaFunction = () => {
  return [
    { title: 'Track User Actions - VapeHub Admin' },
    { name: 'description', content: 'Real-time user action tracking' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user || user.role !== 'admin') {
    return redirect('/login');
  }

  // Get recent activities (last 50)
  const recentActivities = await caller.admin.getRecentActivity({ limit: 50 });

  return { recentActivities };
}

export default function TrackUserActionsPage({ loaderData }: Route.ComponentProps) {
  const { isSignedIn } = useAuth();
  const [activities, setActivities] = useState(loaderData.recentActivities);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    // In a real app, would refetch data
    setRefreshing(false);
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString();
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-slate-800/50 border-slate-700/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-200 flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              Recent Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">{activities.length}</div>
            <p className="text-xs text-slate-400 mt-1">Last 50 actions</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-200 flex items-center gap-2">
              <User className="w-4 h-4 text-purple-400" />
              Active Users Today
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">
              {new Set(
                activities
                  .filter((a: any) => {
                    const now = new Date();
                    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                    return new Date(a.timestamp) >= todayStart;
                  })
                  .map((a: any) => a.userEmail)
              ).size}
            </div>
            <p className="text-xs text-slate-400 mt-1">Unique users</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-200 flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-400" />
              Last Update
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">Just now</div>
            <p className="text-xs text-slate-400 mt-1">Real-time tracking</p>
          </CardContent>
        </Card>
      </div>

      {/* Activity Feed */}
      <Card className="bg-slate-800/50 border-slate-700/50">
        <CardHeader>
          <CardTitle className="text-white">Real-Time Activity Feed</CardTitle>
          <CardDescription className="text-slate-400">
            Live user actions and system events
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {activities.length > 0 ? (
              activities.map((activity: any) => (
                <div
                  key={activity.id}
                  className="flex items-start gap-4 p-3 bg-slate-700/20 rounded-lg border border-slate-700/50 hover:bg-slate-700/30 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-cyan-500/20 text-cyan-300">
                        {activity.action.replace(/_/g, ' ')}
                      </span>
                      <span className="text-sm text-slate-400">
                        {activity.entityType && `on ${activity.entityType}`}
                      </span>
                    </div>
                    <div className="mt-2 text-sm">
                      <p className="text-slate-200">
                        <strong>{activity.userName}</strong>
                      </p>
                      {activity.userEmail && (
                        <p className="text-xs text-slate-500">{activity.userEmail}</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-xs text-slate-500 whitespace-nowrap">
                    <p>{formatTime(activity.timestamp)}</p>
                    <p>{formatDate(activity.timestamp)}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-400">No recent activities</div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Info Box */}
      <Card className="bg-slate-700/20 border-slate-600/50">
        <CardContent className="pt-6">
          <p className="text-sm text-slate-300">
            This feed shows the last 50 user actions in real-time. Click on
            <span className="font-mono text-cyan-300 mx-1">Activity History</span>
            for detailed filtering and search capabilities.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
