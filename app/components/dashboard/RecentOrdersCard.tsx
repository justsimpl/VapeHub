import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Badge } from '~/components/ui/badge';
import { Package, ArrowRight } from 'lucide-react';
import type { Order, OrderItem } from '~/db/schema';

interface RecentOrdersCardProps {
  orders: Array<{
    order: Order;
    items: OrderItem[];
  }>;
}

const ORDER_STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  confirmed: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  processing: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  shipped: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  out_for_delivery: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  delivered: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  completed: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  cancelled: 'bg-red-500/20 text-red-400 border-red-500/30'
};

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(date);
}

export function RecentOrdersCard({ orders }: RecentOrdersCardProps) {
  if (orders.length === 0) {
    return (
      <Card className="bg-card/50 border-border/50">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <Package className="h-5 w-5 text-cyan-400" />
              Recent Orders
            </CardTitle>
            <CardDescription>Your latest purchases</CardDescription>
          </div>
          <a href="/orders" className="text-sm text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
            View all <ArrowRight className="h-3 w-3" />
          </a>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
              <Package className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">No orders yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Start shopping to see your orders here
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-lg flex items-center gap-2">
            <Package className="h-5 w-5 text-cyan-400" />
            Recent Orders
          </CardTitle>
          <CardDescription>Your latest purchases</CardDescription>
        </div>
        <a href="/orders" className="text-sm text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
          View all <ArrowRight className="h-3 w-3" />
        </a>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {orders.map(({ order }) => (
            <a
              key={order.id}
              href={`/orders/${order.id}`}
              className="flex items-center justify-between p-3 rounded-lg hover:bg-white/5 transition-colors border border-border/30 hover:border-border/50"
            >
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">
                  Order #{order.id.slice(0, 8).toUpperCase()}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {formatDate(order.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-semibold text-foreground">
                    ${parseFloat(order.total.toString()).toFixed(2)}
                  </p>
                  <Badge
                    variant="outline"
                    className={`text-xs mt-1 ${ORDER_STATUS_COLORS[order.status] || ORDER_STATUS_COLORS.pending}`}
                  >
                    {order.status.replace(/_/g, ' ')}
                  </Badge>
                </div>
              </div>
            </a>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
