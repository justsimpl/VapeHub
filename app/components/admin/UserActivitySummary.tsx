import { Card } from '~/components/ui/card';
import { TrendingUp } from 'lucide-react';

interface UserActivitySummaryProps {
  stats: {
    newUsersToday: number;
    newUsersWeek: number;
    newUsersMonth: number;
    activeUsers: number;
    totalUsers: number;
    growthTrend: string;
  };
}

export function UserActivitySummary({ stats }: UserActivitySummaryProps) {
  const summaryItems = [
    {
      label: 'New Users Today',
      value: stats.newUsersToday,
      sublabel: 'registrations',
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
    },
    {
      label: 'New This Week',
      value: stats.newUsersWeek,
      sublabel: 'users',
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10',
    },
    {
      label: 'New This Month',
      value: stats.newUsersMonth,
      sublabel: 'users',
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
    },
    {
      label: 'Active Users',
      value: stats.activeUsers,
      sublabel: 'last 7 days',
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10',
    },
  ];

  return (
    <Card className="bg-slate-800/50 border-slate-700/50 p-6">
      <h3 className="text-lg font-semibold text-white mb-6">User Activity</h3>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          {summaryItems.map((item) => (
            <div
              key={item.label}
              className={`rounded-lg ${item.bgColor} p-4 border border-current border-opacity-10`}
            >
              <p className="text-xs text-slate-400 mb-1">{item.label}</p>
              <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
              <p className="text-xs text-slate-500 mt-1">{item.sublabel}</p>
            </div>
          ))}
        </div>

        {/* Growth trend */}
        <div className="mt-4 pt-4 border-t border-slate-700/30">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400">Monthly Growth</p>
              <p className="text-sm font-semibold text-white mt-1">
                {stats.growthTrend}% of total users
              </p>
            </div>
            <div className="text-emerald-500">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Total users info */}
        <div className="pt-2 border-t border-slate-700/30">
          <p className="text-xs text-slate-400">Total Users</p>
          <p className="text-xl font-bold text-white mt-1">{stats.totalUsers}</p>
        </div>
      </div>
    </Card>
  );
}
