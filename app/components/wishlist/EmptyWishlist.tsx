import { Heart, ShoppingBag } from 'lucide-react';
import { Button } from '~/components/ui/button';
import { Link } from 'react-router';

export function EmptyWishlist() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <div className="w-16 h-16 rounded-full bg-pink-500/20 flex items-center justify-center mb-6">
        <Heart className="w-8 h-8 text-pink-400" />
      </div>
      <h3 className="text-2xl font-bold mb-2">Your wishlist is empty</h3>
      <p className="text-muted-foreground text-center mb-8 max-w-sm">
        Start adding products to your wishlist to save them for later
      </p>
      <Link to="/products">
        <Button size="lg" className="gap-2">
          <ShoppingBag className="w-4 h-4" />
          Browse Products
        </Button>
      </Link>
    </div>
  );
}
