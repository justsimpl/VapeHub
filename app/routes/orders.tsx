import type { MetaFunction } from 'react-router';
import { useNavigate, Link } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/orders';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { Button } from '~/components/ui/button';
import { Card } from '~/components/ui/card';
import { ChevronRight, Package, ShoppingBag, ImageIcon } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '~/components/ui/select';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '~/components/ui/pagination';

export const meta: MetaFunction = () => {
  return [
    { title: 'Order History - VapeHub' },
    { name: 'description', content: 'View your order history and track shipments' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn) {
    return redirect('/login');
  }

  const url = new URL(request.url);
  const page = parseInt(url.searchParams.get('page') || '1');
  const status = url.searchParams.get('status') || undefined;

  const result = await caller.order.getOrders({
    page,
    limit: 10,
    status,
  });

  return {
    user,
    orders: result.orders,
    total: result.total,
    page: result.page,
    totalPages: result.totalPages,
    currentStatus: status,
  };
}

const ORDER_STATUSES = [
  { value: '', label: 'All Orders' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  confirmed: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  processing: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  shipped: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  out_for_delivery: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  delivered: 'bg-green-500/20 text-green-300 border-green-500/30',
  cancelled: 'bg-red-500/20 text-red-300 border-red-500/30',
};

function formatCurrency(amount: string | number): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(num);
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(date));
}

export default function OrdersPage({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();
  const [selectedStatus, setSelectedStatus] = useState(loaderData.currentStatus || '');

  const handleStatusChange = (status: string) => {
    const newParams = new URLSearchParams();
    if (status) {
      newParams.set('status', status);
    }
    navigate(`/orders?${newParams.toString()}`);
  };

  const handlePageChange = (page: number) => {
    const newParams = new URLSearchParams();
    newParams.set('page', page.toString());
    if (selectedStatus) {
      newParams.set('status', selectedStatus);
    }
    navigate(`/orders?${newParams.toString()}`);
  };

  if (loaderData.orders.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-white mb-8">Order History</h1>

          <Card className="bg-slate-800/50 border-slate-700/50 p-8 text-center">
            <ShoppingBag className="w-16 h-16 mx-auto text-slate-400 mb-4" />
            <h2 className="text-2xl font-semibold text-white mb-2">No Orders Yet</h2>
            <p className="text-slate-300 mb-6">
              You haven't placed any orders yet. Start shopping to see your orders here.
            </p>
            <Button
              onClick={() => navigate('/products')}
              className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
            >
              Continue Shopping
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-8">Order History</h1>

        {/* Filters */}
        <div className="mb-6 flex gap-4 items-center">
          <Select value={selectedStatus || 'all'} onValueChange={(val) => handleStatusChange(val === 'all' ? '' : val)}>
            <SelectTrigger className="w-48 bg-slate-800 border-slate-700">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              <SelectItem value="all">All Orders</SelectItem>
              {ORDER_STATUSES.filter(s => s.value).map((status) => (
                <SelectItem key={status.value} value={status.value}>
                  {status.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selectedStatus && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleStatusChange('')}
              className="text-slate-300"
            >
              Clear Filter
            </Button>
          )}
        </div>

        {/* Orders List */}
        <div className="space-y-4">
          {loaderData.orders.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="block group"
            >
              <Card className="bg-slate-800/50 border-slate-700/50 hover:border-cyan-500/50 transition-colors cursor-pointer p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <Package className="w-5 h-5 text-slate-400" />
                      <h3 className="text-lg font-semibold text-white">
                        Order #{order.id.slice(0, 8).toUpperCase()}
                      </h3>
                    </div>
                    <p className="text-sm text-slate-400 mb-3">
                      {formatDate(order.createdAt)}
                    </p>

                    {/* Item previews */}
                    {order.items && order.items.length > 0 && (
                      <div className="flex items-center gap-3 mb-3">
                        <div className="flex -space-x-2">
                          {order.items.map((item, idx) => (
                            <div
                              key={idx}
                              className="w-10 h-10 rounded-lg bg-slate-700/50 border-2 border-slate-800 overflow-hidden flex items-center justify-center"
                            >
                              {item.imageUrl ? (
                                <img
                                  src={item.imageUrl}
                                  alt={item.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <ImageIcon className="w-5 h-5 text-slate-500" />
                              )}
                            </div>
                          ))}
                          {order.itemCount > 3 && (
                            <div className="w-10 h-10 rounded-lg bg-slate-700 border-2 border-slate-800 flex items-center justify-center">
                              <span className="text-xs text-slate-300 font-medium">
                                +{order.itemCount - 3}
                              </span>
                            </div>
                          )}
                        </div>
                        <span className="text-sm text-slate-400">
                          {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-3">
                      <span
                        className={`px-3 py-1 rounded-full text-sm border ${
                          STATUS_COLORS[order.status] || STATUS_COLORS.pending
                        }`}
                      >
                        {order.status.split('_').join(' ').charAt(0).toUpperCase() +
                          order.status.split('_').join(' ').slice(1)}
                      </span>
                      <span className="px-3 py-1 rounded-full text-sm bg-slate-700/50 text-slate-300 border border-slate-600/50">
                        {order.fulfillmentType.charAt(0).toUpperCase() +
                          order.fulfillmentType.slice(1)}
                      </span>
                    </div>
                  </div>

                  <div className="text-right flex flex-col items-end gap-2">
                    <p className="text-xl font-bold text-white">
                      {formatCurrency(order.total)}
                    </p>
                    <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-cyan-400 transition-colors" />
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>

        {/* Pagination */}
        {loaderData.totalPages > 1 && (
          <div className="mt-8 flex justify-center">
            <Pagination>
              <PaginationContent className="gap-1">
                {loaderData.page > 1 && (
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => handlePageChange(loaderData.page - 1)}
                      className="cursor-pointer"
                    />
                  </PaginationItem>
                )}

                {Array.from({ length: loaderData.totalPages }, (_, i) => i + 1).map(
                  (p) => (
                    <PaginationItem key={p}>
                      {p === loaderData.page ? (
                        <span className="px-3 py-1 rounded-md bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-sm">
                          {p}
                        </span>
                      ) : (
                        <PaginationLink
                          onClick={() => handlePageChange(p)}
                          className="cursor-pointer"
                        >
                          {p}
                        </PaginationLink>
                      )}
                    </PaginationItem>
                  )
                )}

                {loaderData.page < loaderData.totalPages && (
                  <PaginationItem>
                    <PaginationNext
                      onClick={() => handlePageChange(loaderData.page + 1)}
                      className="cursor-pointer"
                    />
                  </PaginationItem>
                )}
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>
    </div>
  );
}
