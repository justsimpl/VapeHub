import type { MetaFunction } from 'react-router';
import { useNavigate } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/admin.orders.$orderId';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { useFetcher } from 'react-router';
import { Button } from '~/components/ui/button';
import { Card } from '~/components/ui/card';
import { ChevronLeft, MapPin, AlertCircle } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '~/components/ui/select';
import { Textarea } from '~/components/ui/textarea';

export const meta: MetaFunction = () => {
  return [
    { title: 'Order Details - Admin - VapeHub' },
    { name: 'description', content: 'Manage order details' },
  ];
};

export async function loader({ request, params }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user || user.role !== 'admin') {
    return redirect('/');
  }

  const { orderId } = params;
  if (!orderId) {
    throw new Response('Order ID is required', { status: 400 });
  }

  // Get order details as admin doesn't have userId restriction
  const allOrders = await caller.admin.getAllOrders({
    page: 1,
    limit: 1,
    search: orderId.slice(0, 8),
  });

  if (allOrders.orders.length === 0) {
    throw new Response('Order not found', { status: 404 });
  }

  const order = allOrders.orders[0];

  return {
    user,
    order,
  };
}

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

export async function action({ request, params }: Route.ActionArgs) {
  if (request.method !== 'POST') {
    return { error: 'Method not allowed' };
  }

  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user || user.role !== 'admin') {
    return redirect('/');
  }

  const { orderId } = params;
  const formData = await request.formData();
  const intent = formData.get('intent');

  if (intent === 'updateStatus') {
    const newStatus = formData.get('newStatus') as string;
    const reason = formData.get('reason') as string;

    await caller.order.updateOrderStatus({
      orderId: orderId!,
      newStatus,
      reason: reason || undefined,
    });

    return { success: true, message: 'Order status updated' };
  }

  if (intent === 'addNote') {
    const note = formData.get('note') as string;

    await caller.order.addOrderNote({
      orderId: orderId!,
      note,
    });

    return { success: true, message: 'Note added' };
  }

  if (intent === 'refund') {
    const amount = formData.get('amount') as string;
    const reason = formData.get('reason') as string;

    await caller.admin.initiateRefund({
      orderId: orderId!,
      amount: parseFloat(amount),
      reason,
    });

    return { success: true, message: 'Refund initiated' };
  }

  return { error: 'Unknown intent' };
}

export default function AdminOrderDetailPage({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();
  const fetcher = useFetcher();
  const order = loaderData.order;
  const [newStatus, setNewStatus] = useState(order.status);
  const [newNote, setNewNote] = useState('');

  const statuses = [
    'pending',
    'confirmed',
    'processing',
    'shipped',
    'out_for_delivery',
    'delivered',
    'cancelled',
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/admin/orders')}
          className="text-slate-400 hover:text-white"
        >
          <ChevronLeft className="w-6 h-6" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-white">
            Order #{order.id.slice(0, 8).toUpperCase()}
          </h1>
          <p className="text-slate-400 text-sm">{formatDate(order.createdAt)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Status Update */}
          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h2 className="text-xl font-semibold text-white mb-4">Update Order Status</h2>
            <fetcher.Form method="post" className="space-y-4">
              <input type="hidden" name="intent" value="updateStatus" />

              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm text-slate-400 mb-2">New Status</label>
                  <Select value={newStatus} onValueChange={setNewStatus}>
                    <SelectTrigger className="bg-slate-700 border-slate-600">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      {statuses.map((status) => (
                        <SelectItem key={status} value={status}>
                          {status.split('_').join(' ').toUpperCase()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <input type="hidden" name="newStatus" value={newStatus} />
                </div>

                <div className="flex-1">
                  <label className="block text-sm text-slate-400 mb-2">Reason (optional)</label>
                  <input
                    type="text"
                    name="reason"
                    placeholder="Why is this changing?"
                    className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder:text-slate-500 text-sm"
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="bg-cyan-600 hover:bg-cyan-500"
                disabled={fetcher.state !== 'idle'}
              >
                {fetcher.state !== 'idle' ? 'Updating...' : 'Update Status'}
              </Button>
            </fetcher.Form>
          </Card>

          {/* Order Details */}
          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h2 className="text-xl font-semibold text-white mb-4">Order Information</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-slate-400">Customer</p>
                <p className="text-white font-medium">{order.customerName}</p>
                <p className="text-sm text-slate-400">{order.customerEmail}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Total</p>
                <p className="text-white font-bold text-lg">{formatCurrency(order.total)}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Fulfillment Type</p>
                <p className="text-white font-medium capitalize">{order.fulfillmentType}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400">Payment Method</p>
                <p className="text-white font-medium capitalize">
                  {order.paymentMethod || 'Unknown'}
                </p>
              </div>
            </div>

            {order.trackingNumber && (
              <div className="mt-4 pt-4 border-t border-slate-700/50">
                <p className="text-sm text-slate-400">Tracking Number</p>
                <p className="text-white font-mono">{order.trackingNumber}</p>
              </div>
            )}
          </Card>

          {/* Add Note */}
          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h2 className="text-xl font-semibold text-white mb-4">Internal Notes</h2>
            <fetcher.Form method="post" className="space-y-4">
              <input type="hidden" name="intent" value="addNote" />

              <Textarea
                name="note"
                placeholder="Add an internal note about this order..."
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 min-h-[120px]"
              />

              <Button
                type="submit"
                className="bg-purple-600 hover:bg-purple-500"
                disabled={!newNote || fetcher.state !== 'idle'}
              >
                {fetcher.state !== 'idle' ? 'Adding...' : 'Add Note'}
              </Button>
            </fetcher.Form>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Current Status */}
          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h3 className="text-sm font-semibold text-slate-400 mb-3">Current Status</h3>
            <div
              className={`px-4 py-3 rounded-lg text-center font-semibold border ${
                STATUS_COLORS[order.status] || STATUS_COLORS.pending
              }`}
            >
              {order.status.split('_').join(' ').toUpperCase()}
            </div>
          </Card>

          {/* Refund Action */}
          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h3 className="text-sm font-semibold text-slate-400 mb-3">Refund</h3>
            <fetcher.Form method="post" className="space-y-3">
              <input type="hidden" name="intent" value="refund" />

              <input
                type="number"
                name="amount"
                placeholder="Amount"
                defaultValue={order.total}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder:text-slate-500 text-sm"
                step="0.01"
              />

              <Textarea
                name="reason"
                placeholder="Reason for refund..."
                className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 text-sm min-h-[80px]"
              />

              <Button
                type="submit"
                variant="destructive"
                className="w-full bg-red-600 hover:bg-red-500"
                disabled={fetcher.state !== 'idle'}
              >
                {fetcher.state !== 'idle' ? 'Processing...' : 'Initiate Refund'}
              </Button>
            </fetcher.Form>
          </Card>

          {/* Order Created */}
          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h3 className="text-sm font-semibold text-slate-400 mb-3">Order Details</h3>
            <div className="space-y-2 text-sm">
              <div>
                <p className="text-slate-400">Created</p>
                <p className="text-white">{formatDate(order.createdAt)}</p>
              </div>
              <div>
                <p className="text-slate-400">Last Updated</p>
                <p className="text-white">{formatDate(order.updatedAt)}</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
