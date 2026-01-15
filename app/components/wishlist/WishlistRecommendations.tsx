import { Heart } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { useWishlist } from '~/utils/wishlist';
import { ScrollArea, ScrollBar } from '~/components/ui/scroll-area';
import { Link } from 'react-router';
import { useState } from 'react';

export function WishlistRecommendations() {
  const wishlist = useWishlist();
  const [toggledItems, setToggledItems] = useState<Set<string>>(new Set());

  const toggleWishlist = async (productId: string) => {
    const isCurrentlyInWishlist = toggledItems.has(productId);

    if (isCurrentlyInWishlist) {
      await wishlist.removeFromWishlist(productId);
      setToggledItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(productId);
        return newSet;
      });
    } else {
      await wishlist.addToWishlist(productId);
      setToggledItems((prev) => new Set(prev).add(productId));
    }
  };

  if (wishlist.recommendations.length === 0) {
    return null;
  }

  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Heart className="h-5 w-5 text-pink-400" />
          Recommended For You
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="w-full">
          <div className="flex gap-4">
            {wishlist.recommendations.map((product) => {
              const displayPrice =
                product.isOnSale && product.salePrice
                  ? parseFloat(product.salePrice)
                  : parseFloat(product.price);

              const isOutOfStock = product.inventory <= 0;
              const isInWishlist = toggledItems.has(product.id);

              return (
                <div
                  key={product.id}
                  className="flex-shrink-0 w-40"
                >
                  <Link
                    to={`/products/${product.id}`}
                    className="block mb-3 rounded-lg overflow-hidden bg-slate-800 aspect-square"
                  >
                    {product.thumbnailUrl ? (
                      <img
                        src={product.thumbnailUrl}
                        alt={product.name}
                        className="w-full h-full object-cover hover:scale-105 transition-transform"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-500">
                        No image
                      </div>
                    )}
                  </Link>

                  <Link
                    to={`/products/${product.id}`}
                    className="text-sm font-semibold line-clamp-2 hover:text-cyan-400 transition-colors block mb-2"
                  >
                    {product.name}
                  </Link>

                  <div className="mb-3">
                    <span className="text-base font-bold text-cyan-400">
                      ${displayPrice.toFixed(2)}
                    </span>
                  </div>

                  <Button
                    size="sm"
                    variant={isInWishlist ? 'default' : 'outline'}
                    className="w-full gap-2"
                    onClick={() => toggleWishlist(product.id)}
                    disabled={isOutOfStock}
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isInWishlist ? 'fill-current' : ''
                      }`}
                    />
                    {isInWishlist ? 'Saved' : 'Save'}
                  </Button>
                </div>
              );
            })}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
