import type { MetaFunction } from 'react-router';
import { Outlet, useNavigate, useLocation } from 'react-router';
import type { Route } from './+types/delivery';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { Button } from '~/components/ui/button';
import { LayoutGrid, Package, LogOut, BarChart3, MapPin, Clock, TrendingUp } from 'lucide-react';

export const meta: MetaFunction = () => {
  return [
    { title: 'Delivery Partner Dashboard - VapeHub' },
    { name: 'description', content: 'Delivery partner control panel' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user) {
    return redirect('/login');
  }

  if (user.role !== 'delivery_partner') {
    return redirect('/');
  }

  return { user };
}

export default function DeliveryLayout({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;

  const navItems = [
    {
      label: 'Overview',
      href: '/delivery',
      icon: LayoutGrid,
      active: currentPath === '/delivery',
    },
    {
      label: 'Active',
      href: '/delivery/active',
      icon: Package,
      active: currentPath.startsWith('/delivery/active'),
    },
    {
      label: 'History',
      href: '/delivery/history',
      icon: Clock,
      active: currentPath === '/delivery/history',
    },
    {
      label: 'Earnings',
      href: '/delivery/earnings',
      icon: TrendingUp,
      active: currentPath === '/delivery/earnings',
    },
  ];

  const handleLogout = async () => {
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Sidebar */}
      <div className="fixed left-0 top-0 w-64 h-screen bg-slate-900 border-r border-slate-800 flex flex-col">
        {/* Logo */}
        <div className="p-6 border-b border-slate-800">
          <h1 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
            VapeHub Delivery
          </h1>
          <p className="text-xs text-slate-500 mt-1">Partner Dashboard</p>
        </div>

        {/* Nav Items */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.href}
                onClick={() => navigate(item.href)}
                className={`w-full text-left px-4 py-3 rounded-lg flex items-center gap-3 transition-all ${
                  item.active
                    ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User Info & Logout */}
        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="px-4 py-3 bg-slate-800/50 rounded-lg">
            <p className="text-xs text-slate-500">Logged in as</p>
            <p className="text-sm font-medium text-white truncate">{loaderData.user?.email}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className="w-full bg-slate-800 hover:bg-slate-700 border-slate-700"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64">
        <div className="p-6">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
