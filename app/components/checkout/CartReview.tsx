import { CartItem } from '~/components/cart/CartItem';
import { useCart } from '~/utils/cart';

export function CartReview() {
  const cart = useCart();

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <p className="text-slate-400">No items in cart</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold mb-4">Order Summary</h3>

      <div className="space-y-4">
        {cart.items.map((item) => (
          <CartItem key={item.id} item={item} readOnly />
        ))}
      </div>

      {/* Cart Summary Totals */}
      {cart.totals && (
        <div className="mt-6 pt-6 border-t border-slate-700/50 space-y-2">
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
            <span className="text-slate-400">Tax</span>
            <span className="text-slate-300">${cart.totals.tax.toFixed(2)}</span>
          </div>

          <div className="flex justify-between font-semibold pt-2 border-t border-slate-700/50">
            <span>Total</span>
            <span className="text-cyan-400">${cart.totals.total.toFixed(2)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
