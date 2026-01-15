import type { MetaFunction } from 'react-router';
import { Outlet, useNavigate, useLocation } from 'react-router';
import type { Route } from './+types/admin';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { Button } from '~/components/ui/button';
import { LayoutGrid, Package, Users, LogOut, Boxes, Truck, MapPin, BarChart3, Zap } from 'lucide-react';

export const meta: MetaFunction = () => {
  return [
    { title: 'Admin Dashboard - VapeHub' },
    { name: 'description', content: 'Admin control panel' },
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

export default function AdminLayout({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;

  const navItems = [
    {
      label: 'Dashboard',
      href: '/admin',
      icon: LayoutGrid,
      active: currentPath === '/admin',
    },
    {
      label: 'Orders',
      href: '/admin/orders',
      icon: Package,
      active: currentPath.startsWith('/admin/orders'),
    },
    {
      label: 'Shipments',
      href: '/admin/shipments',
      icon: Truck,
      active: currentPath === '/admin/shipments',
    },
    {
      label: 'Deliveries',
      href: '/admin/deliveries',
      icon: MapPin,
      active: currentPath === '/admin/deliveries',
    },
    {
      label: 'Products',
      href: '/admin/products',
      icon: Boxes,
      active: currentPath.startsWith('/admin/products'),
    },
    {
      label: 'Integrations',
      href: '/admin/integrations',
      icon: Zap,
      active: currentPath.startsWith('/admin/integrations'),
    },
    {
      label: 'Analytics',
      href: '/admin/analytics',
      icon: BarChart3,
      active: currentPath.startsWith('/admin/analytics'),
    },
    {
      label: 'Users',
      href: '/admin/users',
      icon: Users,
      active: currentPath === '/admin/users',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950">
      {/* Sidebar */}
      <div className="fixed left-0 top-0 w-64 h-screen bg-slate-800/50 border-r border-slate-700/50 p-6 flex flex-col">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">VapeHub Admin</h1>
          <p className="text-xs text-slate-400 mt-1">Control Panel</p>
        </div>

        <nav className="flex-1 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.href}
                onClick={() => navigate(item.href)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  item.active
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                    : 'text-slate-300 hover:bg-slate-700/50'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <Button
          variant="outline"
          className="w-full border-slate-600 text-slate-300 hover:bg-red-500/10 hover:text-red-400"
          onClick={() => navigate('/')}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Back to Store
        </Button>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-8">
        <Outlet />
      </div>
    </div>
  );
}
