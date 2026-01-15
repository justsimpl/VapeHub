import { Link } from 'react-router';
import { Button } from '~/components/ui/button';
import { ShoppingCart, ArrowRight } from 'lucide-react';

export function EmptyCart() {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="mb-6">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-600/20 to-cyan-600/20 flex items-center justify-center">
          <ShoppingCart className="w-8 h-8 text-slate-400" />
        </div>
      </div>

      <h2 className="text-2xl font-bold mb-2">Your cart is empty</h2>
      <p className="text-slate-400 mb-8 text-center max-w-sm">
        Looks like you haven't added any items yet. Explore our collection and find your next favorite vape product.
      </p>

      <Link to="/products">
        <Button
          size="lg"
          className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
        >
          Continue Shopping
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </Link>
    </div>
  );
}
