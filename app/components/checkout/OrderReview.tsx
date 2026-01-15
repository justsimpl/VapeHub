import { Button } from '~/components/ui/button';
import { ChevronLeft } from 'lucide-react';
import { CartItem } from '~/components/cart/CartItem';
import { useCart } from '~/utils/cart';
import type { Address } from '~/db/schema/orders';

interface OrderReviewProps {
  fulfillmentType: 'shipping' | 'pickup' | 'delivery';
  shippingAddress?: Address | null;
  onEdit: (step: number) => void;
}

export function OrderReview({
  fulfillmentType,
  shippingAddress,
  onEdit
}: OrderReviewProps) {
  const cart = useCart();

  const fulfillmentText = {
    shipping: 'Shipping (3-7 business days)',
    pickup: 'Free Store Pickup (Ready in 2 hours)',
    delivery: 'Same-Day Local Delivery (30 mins - 2 hours)'
  };

  return (
    <div className="space-y-6">
      {/* Cart Items */}
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Order Items</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(1)}
            className="text-xs"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Edit
          </Button>
        </div>

        <div className="space-y-4">
          {cart.items?.map((item) => (
            <CartItem key={item.id} item={item} readOnly />
          ))}
        </div>
      </div>

      {/* Fulfillment Details */}
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Fulfillment Details</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(2)}
            className="text-xs"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Edit
          </Button>
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-sm text-slate-400 mb-1">Fulfillment Method</p>
            <p className="font-semibold">{fulfillmentText[fulfillmentType]}</p>
          </div>

          {fulfillmentType === 'shipping' && shippingAddress && (
            <div>
              <p className="text-sm text-slate-400 mb-1">Shipping Address</p>
              <div className="text-sm">
                <p className="font-semibold">
                  {shippingAddress.firstName} {shippingAddress.lastName}
                </p>
                <p className="text-slate-300">{shippingAddress.street1}</p>
                {shippingAddress.street2 && (
                  <p className="text-slate-300">{shippingAddress.street2}</p>
                )}
                <p className="text-slate-300">
                  {shippingAddress.city}, {shippingAddress.state} {shippingAddress.zipCode}
                </p>
                <p className="text-slate-300">{shippingAddress.phone}</p>
              </div>
            </div>
          )}

          {fulfillmentType === 'pickup' && (
            <div>
              <p className="text-sm text-slate-400 mb-1">Pickup Location</p>
              <p className="font-semibold">VapeHub Dallas Store</p>
              <p className="text-sm text-slate-300">
                123 Main Street<br />
                Dallas, TX 75201
              </p>
            </div>
          )}

          {fulfillmentType === 'delivery' && (
            <div>
              <p className="text-sm text-slate-400 mb-1">Delivery Service</p>
              <p className="font-semibold">Available Services</p>
              <p className="text-sm text-slate-300">Uber, Lyft, or DoorDash Drive</p>
            </div>
          )}
        </div>
      </div>

      {/* Order Summary */}
      {cart.totals && (
        <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
          <h3 className="text-lg font-semibold mb-4">Order Summary</h3>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Subtotal</span>
              <span className="text-slate-300">${cart.totals.subtotal.toFixed(2)}</span>
            </div>

            {cart.totals.discount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">
                  Discount {cart.totals.discountCode && `(${cart.totals.discountCode})`}
                </span>
                <span className="text-emerald-400">-${cart.totals.discount.toFixed(2)}</span>
              </div>
            )}

            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Estimated Tax</span>
              <span className="text-slate-300">${cart.totals.tax.toFixed(2)}</span>
            </div>

            <div className="border-t border-slate-700/50 pt-2 flex justify-between font-semibold">
              <span>Total</span>
              <span className="text-cyan-400">${cart.totals.total.toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
