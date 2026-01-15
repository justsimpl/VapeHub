import { Link } from 'react-router';
import { Button } from '~/components/ui/button';
import { useCart } from '~/utils/cart';
import { ShoppingCart, ArrowRight } from 'lucide-react';

export function CartSummary() {
  const cart = useCart();

  if (!cart.totals) {
    return null;
  }

  const { subtotal, discount, tax, total, discountCode } = cart.totals;

  return (
    <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6 sticky top-4">
      <h2 className="text-xl font-semibold mb-6">Order Summary</h2>

      {/* Breakdown */}
      <div className="space-y-3 mb-6 pb-6 border-b border-slate-700/50">
        <div className="flex justify-between text-sm">
          <span className="text-slate-400">Subtotal</span>
          <span className="text-slate-300">${subtotal.toFixed(2)}</span>
        </div>

        {discount > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Discount {discountCode && `(${discountCode})`}</span>
            <span className="text-emerald-400">-${discount.toFixed(2)}</span>
          </div>
        )}

        <div className="flex justify-between text-sm">
          <span className="text-slate-400">Estimated Tax</span>
          <span className="text-slate-300">${tax.toFixed(2)}</span>
        </div>
      </div>

      {/* Total */}
      <div className="flex justify-between items-center mb-6">
        <span className="text-lg font-semibold">Total</span>
        <span className="text-2xl font-bold text-cyan-400">${total.toFixed(2)}</span>
      </div>

      {/* Checkout Button */}
      <Link to="/checkout" className="block mb-3">
        <Button
          size="lg"
          className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
        >
          Proceed to Checkout
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </Link>

      {/* Continue Shopping */}
      <Link to="/products" className="block">
        <Button
          size="lg"
          variant="outline"
          className="w-full border-slate-600 hover:bg-slate-700/50"
        >
          Continue Shopping
        </Button>
      </Link>

      {/* Info Text */}
      <p className="text-xs text-slate-500 text-center mt-4">
        Shipping, returns, and taxes calculated at checkout
      </p>
    </div>
  );
}
