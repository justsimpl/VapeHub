import { Link } from 'react-router';
import { Button } from '~/components/ui/button';
import { CheckCircle2, Package, MapPin, Bike, Clock } from 'lucide-react';
import type { Order, OrderItem } from '~/db/schema/orders';
import type { Product } from '~/db/schema';

interface OrderConfirmationProps {
  order: Order;
  items: Array<OrderItem & { product: Product }>;
}

export function OrderConfirmation({ order, items }: OrderConfirmationProps) {
  const fulfillmentDetails = {
    shipping: {
      icon: Package,
      title: 'Shipping',
      time: '3-7 business days',
      description: 'Your order will be shipped via USPS, UPS, or FedEx'
    },
    pickup: {
      icon: MapPin,
      title: 'Free Store Pickup',
      time: 'Ready in 2 hours',
      description: 'Pick up at VapeHub Dallas Store - 123 Main Street'
    },
    delivery: {
      icon: Bike,
      title: 'Same-Day Delivery',
      time: '30 mins - 2 hours',
      description: 'Delivery via Uber, Lyft, or DoorDash Drive'
    }
  };

  const details = fulfillmentDetails[order.fulfillmentType as keyof typeof fulfillmentDetails];
  const Icon = details.icon;

  return (
    <div className="min-h-screen bg-background py-12">
      <div className="container mx-auto max-w-2xl px-4">
        {/* Success Message */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center animate-bounce">
              <CheckCircle2 className="w-8 h-8 text-white" />
            </div>
          </div>

          <h1 className="text-4xl font-bold mb-2">Order Confirmed!</h1>
          <p className="text-lg text-slate-400 mb-4">
            Thank you for your purchase
          </p>

          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6 inline-block">
            <p className="text-sm text-slate-400 mb-1">Order Number</p>
            <p className="text-2xl font-bold text-cyan-400 font-mono">{order.id.slice(0, 8).toUpperCase()}</p>
          </div>
        </div>

        {/* Order Details Cards */}
        <div className="space-y-6 mb-8">
          {/* Fulfillment Details */}
          <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center flex-shrink-0">
                <Icon className="w-6 h-6 text-white" />
              </div>

              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-1">{details.title}</h3>
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-cyan-400" />
                  <p className="text-sm text-slate-300">{details.time}</p>
                </div>
                <p className="text-sm text-slate-400">{details.description}</p>
              </div>
            </div>
          </div>

          {/* Order Items */}
          <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
            <h3 className="text-lg font-semibold mb-4">Order Items</h3>

            <div className="space-y-4">
              {items.map((item) => (
                <div key={item.id} className="flex gap-4 pb-4 border-b border-slate-700/50 last:border-0 last:pb-0">
                  <div className="w-16 h-16 rounded-lg bg-slate-700/50 flex-shrink-0 overflow-hidden">
                    <img
                      src={item.product.thumbnailUrl}
                      alt={item.product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1">
                    <p className="font-semibold">{item.product.name}</p>
                    <p className="text-sm text-slate-400">
                      Qty: {item.quantity} × ${parseFloat(item.unitPrice).toFixed(2)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-semibold">${parseFloat(item.total).toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Order Summary */}
          <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
            <h3 className="text-lg font-semibold mb-4">Order Summary</h3>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Subtotal</span>
                <span>${parseFloat(order.subtotal).toFixed(2)}</span>
              </div>

              {parseFloat(order.discount) > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">
                    Discount {order.discountCode && `(${order.discountCode})`}
                  </span>
                  <span className="text-emerald-400">-${parseFloat(order.discount).toFixed(2)}</span>
                </div>
              )}

              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Tax</span>
                <span>${parseFloat(order.tax).toFixed(2)}</span>
              </div>

              <div className="border-t border-slate-700/50 pt-2 flex justify-between font-semibold">
                <span>Total</span>
                <span className="text-cyan-400">${parseFloat(order.total).toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Order Date */}
          <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6 text-center">
            <p className="text-sm text-slate-400 mb-1">Order Placed</p>
            <p className="text-lg font-semibold">
              {new Date(order.createdAt).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          <Link to="/products" className="block">
            <Button className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 h-11">
              Continue Shopping
            </Button>
          </Link>

          <Link to="/dashboard" className="block">
            <Button variant="outline" className="w-full h-11 border-slate-600 hover:bg-slate-700/50">
              View Order History
            </Button>
          </Link>
        </div>

        {/* Contact Info */}
        <div className="mt-12 p-6 bg-slate-800/20 border border-slate-700/30 rounded-xl text-center">
          <p className="text-sm text-slate-400 mb-2">
            Questions about your order?
          </p>
          <p className="text-sm">
            <a href="mailto:support@vapehub.com" className="text-cyan-400 hover:text-cyan-300">
              support@vapehub.com
            </a>
            {' '} or call us at{' '}
            <a href="tel:+14145551234" className="text-cyan-400 hover:text-cyan-300">
              (414) 555-1234
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
