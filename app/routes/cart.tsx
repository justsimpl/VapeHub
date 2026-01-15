import type { MetaFunction } from 'react-router';
import { useNavigate, Link } from 'react-router';
import { Button } from '~/components/ui/button';
import { ChevronLeft, Zap } from 'lucide-react';
import type { Route } from './+types/cart';
import { useCart } from '~/utils/cart';
import { useAuth } from '~/utils/auth';
import { useEffect } from 'react';
import { CartItem } from '~/components/cart/CartItem';
import { CartSummary } from '~/components/cart/CartSummary';
import { PromoCodeInput } from '~/components/cart/PromoCodeInput';
import { SavedForLater } from '~/components/cart/SavedForLater';
import { EmptyCart } from '~/components/cart/EmptyCart';

export const meta: MetaFunction = () => {
  return [
    { title: 'Shopping Cart - VapeHub' },
    { name: 'description', content: 'Review your shopping cart items' },
  ];
};

export default function CartPage({ }: Route.ComponentProps) {
  const cart = useCart();
  const auth = useAuth();
  const navigate = useNavigate();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (auth.isLoaded && !auth.isSignedIn) {
      navigate('/login');
    }
  }, [auth.isLoaded, auth.isSignedIn, navigate]);

  if (!auth.isLoaded) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!auth.isSignedIn) {
    return null;
  }

  const hasItems = cart.items && cart.items.length > 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold">VapeHub</span>
            </Link>

            <Link to="/products">
              <Button variant="ghost" size="sm">
                <ChevronLeft className="w-4 h-4 mr-2" />
                Back to Shopping
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold mb-8">Shopping Cart</h1>

        {!hasItems ? (
          <EmptyCart />
        ) : (
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2">
              {/* Cart Items List */}
              <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6 mb-8">
                <h2 className="text-lg font-semibold mb-4">
                  Items ({cart.items.length})
                </h2>

                <div>
                  {cart.items.map((item) => (
                    <CartItem key={item.id} item={item} />
                  ))}
                </div>
              </div>

              {/* Saved for Later */}
              {cart.savedItems && cart.savedItems.length > 0 && (
                <SavedForLater />
              )}

              {/* Promo Code */}
              <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
                <PromoCodeInput />
              </div>
            </div>

            {/* Summary Sidebar */}
            <div className="lg:col-span-1">
              <CartSummary />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
