import type { MetaFunction } from 'react-router';
import { Outlet, useNavigate, useLocation } from 'react-router';
import type { Route } from './+types/admin.analytics';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { BarChart3, Activity, TrendingUp, Package, FileText, History } from 'lucide-react';

export const meta: MetaFunction = () => {
  return [
    { title: 'Analytics - VapeHub Admin' },
    { name: 'description', content: 'View analytics and reports' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user) {
    return redirect('/login');
  }

  if (user.role !== 'admin') {
    return redirect('/');
  }

  return { user };
}

export default function AnalyticsLayout({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;

  const navItems = [
    {
      label: 'Activity Dashboard',
      href: '/admin/analytics',
      icon: BarChart3,
      active: currentPath === '/admin/analytics',
    },
    {
      label: 'Track Actions',
      href: '/admin/analytics/activity',
      icon: Activity,
      active: currentPath === '/admin/analytics/activity',
    },
    {
      label: 'Sales Analytics',
      href: '/admin/analytics/sales',
      icon: TrendingUp,
      active: currentPath === '/admin/analytics/sales',
    },
    {
      label: 'Product Performance',
      href: '/admin/analytics/products',
      icon: Package,
      active: currentPath === '/admin/analytics/products',
    },
    {
      label: 'Activity History',
      href: '/admin/analytics/history',
      icon: History,
      active: currentPath === '/admin/analytics/history',
    },
    {
      label: 'Reports',
      href: '/admin/analytics/reports',
      icon: FileText,
      active: currentPath === '/admin/analytics/reports',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Analytics & Activity</h1>
        <p className="text-slate-400 mt-1">Monitor system activity, sales performance, and product metrics</p>
      </div>

      {/* Sub Navigation */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-2 overflow-x-auto">
        <div className="flex gap-2 min-w-min">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.href}
                onClick={() => navigate(item.href)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors whitespace-nowrap text-sm font-medium ${
                  item.active
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                    : 'text-slate-300 hover:bg-slate-700/50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <Outlet />
    </div>
  );
}
