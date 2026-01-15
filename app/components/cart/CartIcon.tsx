import { Link } from 'react-router';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '~/utils/cart';

export function CartIcon() {
  const cart = useCart();
  const itemCount = cart.items.length;

  return (
    <Link
      to="/cart"
      className="relative inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-slate-800/50 transition-colors"
      title="Shopping cart"
    >
      <ShoppingCart className="w-5 h-5 text-slate-400 hover:text-cyan-400 transition-colors" />

      {itemCount > 0 && (
        <span className="absolute top-0 right-0 bg-cyan-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
          {itemCount > 9 ? '9+' : itemCount}
        </span>
      )}
    </Link>
  );
}
