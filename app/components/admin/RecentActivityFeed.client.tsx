'use client';

import { Card } from '~/components/ui/card';
import {
  ShoppingCart,
  UserPlus,
  Eye,
  CreditCard,
  AlertCircle,
  Truck,
  CheckCircle,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface Activity {
  id: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: any;
  timestamp: Date;
  userName: string;
  userEmail?: string;
}

interface RecentActivityFeedProps {
  activities: Activity[];
}

function getActivityIcon(action: string) {
  switch (action) {
    case 'order_placed':
      return <ShoppingCart className="w-4 h-4" />;
    case 'user_registered':
      return <UserPlus className="w-4 h-4" />;
    case 'product_viewed':
      return <Eye className="w-4 h-4" />;
    case 'payment_completed':
      return <CreditCard className="w-4 h-4" />;
    case 'payment_failed':
      return <AlertCircle className="w-4 h-4" />;
    case 'order_shipped':
      return <Truck className="w-4 h-4" />;
    case 'order_delivered':
      return <CheckCircle className="w-4 h-4" />;
    default:
      return <AlertCircle className="w-4 h-4" />;
  }
}

function getActivityColor(action: string): string {
  switch (action) {
    case 'order_placed':
      return 'bg-blue-500/10 text-blue-500';
    case 'user_registered':
      return 'bg-green-500/10 text-green-500';
    case 'product_viewed':
      return 'bg-purple-500/10 text-purple-500';
    case 'payment_completed':
      return 'bg-emerald-500/10 text-emerald-500';
    case 'payment_failed':
      return 'bg-red-500/10 text-red-500';
    case 'order_shipped':
      return 'bg-cyan-500/10 text-cyan-500';
    case 'order_delivered':
      return 'bg-emerald-500/10 text-emerald-500';
    default:
      return 'bg-slate-500/10 text-slate-500';
  }
}

function formatActionLabel(action: string): string {
  return action
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function RecentActivityFeed({ activities }: RecentActivityFeedProps) {
  return (
    <Card className="bg-slate-800/50 border-slate-700/50 p-6">
      <h3 className="text-lg font-semibold text-white mb-6">Recent Activity</h3>
      <div className="h-[400px] overflow-y-auto pr-4 space-y-4">
        {activities.length === 0 ? (
          <p className="text-center text-slate-400 py-8">No activity yet</p>
        ) : (
          activities.map((activity) => (
            <div
              key={activity.id}
              className="flex items-center gap-4 pb-4 border-b border-slate-700/30 last:border-b-0"
            >
              <div className={`rounded-lg p-2 ${getActivityColor(activity.action)}`}>
                {getActivityIcon(activity.action)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white">
                  {formatActionLabel(activity.action)}
                </p>
                <p className="text-xs text-slate-400">
                  by {activity.userName}
                </p>
              </div>
              <div className="text-xs text-slate-500 whitespace-nowrap">
                {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
