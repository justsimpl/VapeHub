import { Card } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { Link } from 'react-router';
import { Plus, Package, Users, BarChart3 } from 'lucide-react';

export function QuickActionsPanel() {
  const actions = [
    {
      label: 'Add New Product',
      icon: Plus,
      href: '/admin/products/new',
      color: 'bg-blue-500/10 text-blue-500 hover:bg-blue-500/20',
    },
    {
      label: 'View All Orders',
      icon: Package,
      href: '/admin/orders',
      color: 'bg-purple-500/10 text-purple-500 hover:bg-purple-500/20',
    },
    {
      label: 'Manage Users',
      icon: Users,
      href: '/admin/users',
      color: 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20',
    },
    {
      label: 'View Reports',
      icon: BarChart3,
      href: '/admin/reports',
      color: 'bg-amber-500/10 text-amber-500 hover:bg-amber-500/20',
    },
  ];

  return (
    <Card className="bg-slate-800/50 border-slate-700/50 p-6">
      <h3 className="text-lg font-semibold text-white mb-6">Quick Actions</h3>
      <div className="grid grid-cols-1 gap-3">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Link key={action.href} to={action.href}>
              <Button
                variant="ghost"
                className={`w-full justify-start gap-3 ${action.color} border border-current border-opacity-20`}
              >
                <Icon className="w-5 h-5" />
                {action.label}
              </Button>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}
