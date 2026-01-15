import type { MetaFunction } from 'react-router';
import { Outlet, useNavigate, useLocation } from 'react-router';
import type { Route } from './+types/admin.integrations';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { Settings, CreditCard, Truck, MapPin, MessageSquare, Upload } from 'lucide-react';

export const meta: MetaFunction = () => {
  return [
    { title: 'Integrations - VapeHub Admin' },
    { name: 'description', content: 'Manage integrations and API connections' },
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

export default function IntegrationsLayout({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;

  const navItems = [
    {
      label: 'Overview',
      href: '/admin/integrations',
      icon: Settings,
      active: currentPath === '/admin/integrations',
    },
    {
      label: 'Payments',
      href: '/admin/integrations/payments',
      icon: CreditCard,
      active: currentPath === '/admin/integrations/payments',
    },
    {
      label: 'Shipping',
      href: '/admin/integrations/shipping',
      icon: Truck,
      active: currentPath === '/admin/integrations/shipping',
    },
    {
      label: 'Delivery',
      href: '/admin/integrations/delivery',
      icon: MapPin,
      active: currentPath === '/admin/integrations/delivery',
    },
    {
      label: 'Support',
      href: '/admin/integrations/messaging',
      icon: MessageSquare,
      active: currentPath === '/admin/integrations/messaging',
    },
    {
      label: 'Product Import',
      href: '/admin/integrations/import',
      icon: Upload,
      active: currentPath === '/admin/integrations/import',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Breadcrumb-like header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Integrations</h1>
        <p className="text-slate-400 mt-2">Manage external APIs and service integrations</p>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-slate-700">
        <div className="flex gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.href}
                onClick={() => navigate(item.href)}
                className={`flex items-center gap-2 px-4 py-3 font-medium text-sm whitespace-nowrap border-b-2 transition-colors ${
                  item.active
                    ? 'border-cyan-500 text-cyan-300'
                    : 'border-transparent text-slate-400 hover:text-slate-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Page Content */}
      <div className="mt-6">
        <Outlet />
      </div>
    </div>
  );
}
