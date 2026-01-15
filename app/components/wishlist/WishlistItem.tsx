import { useState } from 'react';
import { Card, CardContent } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { Badge } from '~/components/ui/badge';
import { Trash2, ShoppingCart, Heart } from 'lucide-react';
import { Link } from 'react-router';
import { useWishlist } from '~/utils/wishlist';
import type { WishlistItem as WishlistItemType } from '~/utils/wishlist';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '~/components/ui/alert-dialog';

interface Props {
  item: WishlistItemType;
}

export function WishlistItem({ item }: Props) {
  const wishlist = useWishlist();
  const [showRemoveDialog, setShowRemoveDialog] = useState(false);

  const product = item.product;
  if (!product) return null;

  const displayPrice = product.isOnSale && product.salePrice
    ? parseFloat(product.salePrice)
    : parseFloat(product.price);

  const originalPrice = product.isOnSale && product.salePrice
    ? parseFloat(product.price)
    : null;

  const isOutOfStock = product.inventory <= 0;

  const handleRemove = async () => {
    await wishlist.removeFromWishlist(product.id);
    setShowRemoveDialog(false);
  };

  const handleMoveToCart = async () => {
    await wishlist.moveToCart(product.id);
  };

  return (
    <>
      <Card className="bg-card/50 border-border/50 overflow-hidden hover:border-border transition-colors">
        <CardContent className="p-0">
          <div className="flex gap-4">
            {/* Product Image */}
            <Link
              to={`/products/${product.id}`}
              className="flex-shrink-0 w-24 h-24 bg-slate-800 rounded-lg overflow-hidden"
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

            {/* Product Details */}
            <div className="flex-1 p-4 flex flex-col justify-between">
              <div>
                <Link
                  to={`/products/${product.id}`}
                  className="text-sm font-semibold hover:text-cyan-400 transition-colors line-clamp-2"
                >
                  {product.name}
                </Link>

                {/* Price */}
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-lg font-bold text-cyan-400">
                    ${displayPrice.toFixed(2)}
                  </span>
                  {originalPrice && (
                    <span className="text-sm text-muted-foreground line-through">
                      ${originalPrice.toFixed(2)}
                    </span>
                  )}
                </div>

                {/* Stock Status */}
                <div className="mt-2">
                  {isOutOfStock ? (
                    <Badge variant="destructive" className="text-xs">
                      Out of Stock
                    </Badge>
                  ) : product.inventory < 5 ? (
                    <Badge variant="outline" className="text-xs">
                      Low Stock ({product.inventory})
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="text-xs">
                      In Stock
                    </Badge>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-3">
                <Button
                  size="sm"
                  variant="secondary"
                  className="flex-1 gap-2"
                  onClick={handleMoveToCart}
                  disabled={isOutOfStock}
                >
                  <ShoppingCart className="w-4 h-4" />
                  Move to Cart
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => setShowRemoveDialog(true)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Remove Confirmation Dialog */}
      <AlertDialog open={showRemoveDialog} onOpenChange={setShowRemoveDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove from Wishlist?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove "{product.name}" from your
              wishlist? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-3 justify-end">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemove}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
