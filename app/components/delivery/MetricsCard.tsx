import { Card, CardContent } from '~/components/ui/card';
import { LucideIcon } from 'lucide-react';
import { cn } from '~/lib/utils';

interface MetricsCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  subtext?: string;
  trend?: 'up' | 'down' | 'neutral';
  className?: string;
}

export function MetricsCard({ icon: Icon, label, value, subtext, trend, className }: MetricsCardProps) {
  return (
    <Card className={cn('bg-slate-800/50 border-slate-700/50 backdrop-blur', className)}>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm text-slate-400 mb-2">{label}</p>
            <p className="text-3xl font-bold text-white mb-1">{value}</p>
            {subtext && <p className="text-xs text-slate-500">{subtext}</p>}
          </div>
          <div className="ml-4 p-3 rounded-lg bg-gradient-to-br from-purple-600/20 to-cyan-600/20">
            <Icon className="w-6 h-6 text-cyan-400" />
          </div>
        </div>
        {trend && (
          <div className="mt-3 pt-3 border-t border-slate-700/30">
            <p className={cn('text-xs font-medium', {
              'text-emerald-400': trend === 'up',
              'text-red-400': trend === 'down',
              'text-slate-400': trend === 'neutral',
            })}>
              {trend === 'up' && '↑'} {trend === 'down' && '↓'} {subtext}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
