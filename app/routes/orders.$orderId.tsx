import type { MetaFunction } from 'react-router';
import { useNavigate } from 'react-router';
import type { Route } from './+types/orders.$orderId';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { Button } from '~/components/ui/button';
import { Card } from '~/components/ui/card';
import { ChevronLeft, Package, Truck, MapPin, Calendar, AlertCircle } from 'lucide-react';

export const meta: MetaFunction = () => {
  return [
    { title: 'Order Details - VapeHub' },
    { name: 'description', content: 'View your order details and tracking information' },
  ];
};

export async function loader({ request, params }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn) {
    return redirect('/login');
  }

  const { orderId } = params;
  if (!orderId) {
    throw new Response('Order ID is required', { status: 400 });
  }

  const result = await caller.order.getOrderById({ orderId });

  if (!result.order) {
    throw new Response('Order not found', { status: 404 });
  }

  return {
    user,
    ...result,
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
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
}

export default function OrderDetailPage({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();
  const { order, items, shippingAddress, shipment, deliveryTracking, statusHistory } =
    loaderData;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/orders')}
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
          <span
            className={`px-4 py-2 rounded-full text-sm font-semibold border ${
              STATUS_COLORS[order.status] || STATUS_COLORS.pending
            }`}
          >
            {order.status.split('_').join(' ').toUpperCase()}
          </span>
        </div>

        {/* Order Items */}
        <Card className="bg-slate-800/50 border-slate-700/50 p-6 mb-6">
          <h2 className="text-xl font-semibold text-white mb-4">Items</h2>
          <div className="space-y-4">
            {items.map((item, idx) => (
              <div key={idx} className="flex gap-4 pb-4 border-b border-slate-700/50 last:border-0">
                <div className="flex-1">
                  <h3 className="text-white font-medium">{item.product.name}</h3>
                  {item.variant && (
                    <p className="text-sm text-slate-400">
                      {item.variant.flavor && `Flavor: ${item.variant.flavor}`}
                      {item.variant.flavor && item.variant.nicotineStrength && ' • '}
                      {item.variant.nicotineStrength && `Nicotine: ${item.variant.nicotineStrength}`}
                    </p>
                  )}
                  <p className="text-sm text-slate-400 mt-1">Qty: {item.quantity}</p>
                </div>
                <div className="text-right">
                  <p className="text-white font-semibold">{formatCurrency(item.total)}</p>
                  <p className="text-xs text-slate-400">
                    {formatCurrency(item.unitPrice)} each
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="mt-6 pt-6 border-t border-slate-700/50 space-y-2">
            <div className="flex justify-between text-slate-300">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            {parseFloat(order.discount) > 0 && (
              <div className="flex justify-between text-green-400">
                <span>Discount</span>
                <span>-{formatCurrency(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-300">
              <span>Tax</span>
              <span>{formatCurrency(order.tax)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-white pt-2 border-t border-slate-700/50">
              <span>Total</span>
              <span>{formatCurrency(order.total)}</span>
            </div>
          </div>
        </Card>

        {/* Shipping/Delivery Info */}
        {shippingAddress && (
          <Card className="bg-slate-800/50 border-slate-700/50 p-6 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <MapPin className="w-5 h-5 text-cyan-400" />
              <h2 className="text-xl font-semibold text-white">
                {order.fulfillmentType === 'shipping'
                  ? 'Shipping Address'
                  : order.fulfillmentType === 'pickup'
                    ? 'Pickup Location'
                    : 'Delivery Address'}
              </h2>
            </div>
            <div className="text-slate-300">
              <p>
                {shippingAddress.firstName} {shippingAddress.lastName}
              </p>
              <p>{shippingAddress.street1}</p>
              {shippingAddress.street2 && <p>{shippingAddress.street2}</p>}
              <p>
                {shippingAddress.city}, {shippingAddress.state} {shippingAddress.zipCode}
              </p>
              <p className="mt-2">{shippingAddress.phone}</p>
            </div>
          </Card>
        )}

        {/* Tracking Info */}
        {shipment && order.fulfillmentType === 'shipping' && (
          <Card className="bg-slate-800/50 border-slate-700/50 p-6 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <Truck className="w-5 h-5 text-cyan-400" />
              <h2 className="text-xl font-semibold text-white">Tracking Information</h2>
            </div>
            <div className="space-y-3">
              {shipment.carrier && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Carrier</span>
                  <span className="text-white font-medium">{shipment.carrier}</span>
                </div>
              )}
              {shipment.trackingNumber && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Tracking Number</span>
                  <div className="flex items-center gap-2">
                    <span className="text-white font-mono">{shipment.trackingNumber}</span>
                    {shipment.trackingUrl && (
                      <a
                        href={shipment.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cyan-400 hover:text-cyan-300 text-sm"
                      >
                        Track →
                      </a>
                    )}
                  </div>
                </div>
              )}
              {shipment.lastTrackingEvent && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Last Update</span>
                  <span className="text-white">{shipment.lastTrackingEvent}</span>
                </div>
              )}
            </div>
          </Card>
        )}

        {/* Status Timeline */}
        {statusHistory && statusHistory.length > 0 && (
          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h2 className="text-xl font-semibold text-white mb-4">Order Timeline</h2>
            <div className="space-y-4">
              {statusHistory.map((event, idx) => (
                <div key={idx} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-3 h-3 rounded-full bg-cyan-500 mt-1.5"></div>
                    {idx < statusHistory.length - 1 && (
                      <div className="w-0.5 h-12 bg-slate-700 mt-2"></div>
                    )}
                  </div>
                  <div className="pb-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-white">
                        {event.toStatus.split('_').join(' ').toUpperCase()}
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatDate(event.createdAt)}
                      </span>
                    </div>
                    {event.reason && (
                      <p className="text-sm text-slate-400">{event.reason}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
