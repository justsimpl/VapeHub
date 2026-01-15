import { Card } from '~/components/ui/card';
import { TrendingUp, TrendingDown } from 'lucide-react';
import type { ReactNode } from 'react';

interface MetricCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon?: ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  iconBgColor?: string;
  iconColor?: string;
}

export function MetricCard({
  title,
  value,
  description,
  icon,
  trend,
  iconBgColor = 'bg-cyan-500/10',
  iconColor = 'text-cyan-500',
}: MetricCardProps) {
  return (
    <Card className="bg-slate-800/50 border-slate-700/50 p-6">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-slate-400">{title}</p>
          <div className="mt-2 flex items-baseline gap-2">
            <p className="text-3xl font-bold text-white">{value}</p>
            {trend && (
              <div className={`flex items-center gap-1 text-sm ${trend.isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
                {trend.isPositive ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                <span>{Math.abs(trend.value)}%</span>
              </div>
            )}
          </div>
          {description && (
            <p className="mt-1 text-xs text-slate-500">{description}</p>
          )}
        </div>
        {icon && (
          <div className={`rounded-lg ${iconBgColor} p-3`}>
            <div className={iconColor}>{icon}</div>
          </div>
        )}
      </div>
    </Card>
  );
}
