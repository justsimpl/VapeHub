import { Link } from "react-router";
import { Badge } from "~/components/ui/badge";
import { type Product } from "~/db/schema";
import { ShoppingCart, Heart } from "lucide-react";
import { useState } from "react";
import { useCart } from "~/utils/cart";
import { useWishlist } from "~/utils/wishlist";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const [imageError, setImageError] = useState(false);
  const [isInWishlist, setIsInWishlist] = useState(false);
  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist } = useWishlist();

  const displayPrice = product.isOnSale && product.salePrice ? product.salePrice : product.price;
  const originalPrice = product.isOnSale ? product.price : null;

  return (
    <Link to={`/products/${product.id}`} className="group">
      <div className="relative overflow-hidden rounded-xl bg-card/50 border border-border/50 hover:border-cyan-500/50 transition-all duration-300 hover:shadow-lg hover:shadow-cyan-500/20">
        {/* Product Image */}
        <div className="relative aspect-square overflow-hidden bg-slate-900">
          <img
            src={imageError ? "https://via.placeholder.com/300x300?text=Product" : product.thumbnailUrl}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
            onError={() => setImageError(true)}
          />

          {/* Badges */}
          <div className="absolute top-3 right-3 flex flex-col gap-2">
            {product.isOnSale && (
              <Badge className="bg-red-500/90 text-white border-0">
                Sale
              </Badge>
            )}
            {product.isNewArrival && (
              <Badge className="bg-cyan-500/90 text-white border-0">
                New
              </Badge>
            )}
            {product.inventory === 0 && (
              <Badge className="bg-slate-500/90 text-white border-0">
                Out of Stock
              </Badge>
            )}
          </div>

          {/* Wishlist Button */}
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (isInWishlist) {
                removeFromWishlist(product.id);
                setIsInWishlist(false);
              } else {
                addToWishlist(product.id);
                setIsInWishlist(true);
              }
            }}
            className="absolute top-3 left-3 w-9 h-9 rounded-lg bg-black/50 hover:bg-pink-500 flex items-center justify-center transition-colors duration-200"
          >
            <Heart
              className={`w-5 h-5 ${
                isInWishlist
                  ? 'fill-pink-500 text-pink-500'
                  : 'text-white'
              }`}
            />
          </button>
        </div>

        {/* Product Info */}
        <div className="p-4">
          <h3 className="font-semibold text-sm line-clamp-2 mb-2 group-hover:text-cyan-400 transition-colors">
            {product.name}
          </h3>

          {/* Description */}
          {product.description && (
            <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
              {product.description}
            </p>
          )}

          {/* Price */}
          <div className="flex items-center gap-2 mb-3">
            <span className="text-lg font-bold">
              ${displayPrice}
            </span>
            {originalPrice && originalPrice !== displayPrice && (
              <span className="text-sm text-muted-foreground line-through">
                ${originalPrice}
              </span>
            )}
          </div>

          {/* Add to Cart Button */}
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              addToCart(product.id);
            }}
            className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-purple-600/20 to-cyan-600/20 hover:from-purple-600/40 hover:to-cyan-600/40 border border-purple-500/30 hover:border-cyan-500/50 text-sm font-medium transition-all duration-300 flex items-center justify-center gap-2 group-hover:shadow-md group-hover:shadow-cyan-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={product.inventory === 0}
          >
            <ShoppingCart className="w-4 h-4" />
            {product.inventory === 0 ? "Out of Stock" : "Add to Cart"}
          </button>

          {/* Stock Info */}
          {product.inventory > 0 && product.inventory < 20 && (
            <p className="text-xs text-amber-400 mt-2">
              Only {product.inventory} left in stock
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
