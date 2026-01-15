import type { MetaFunction } from "react-router";
import { Link, useParams } from "react-router";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { ChevronLeft, ShoppingCart, Zap, Heart } from "lucide-react";
import type { Route } from "./+types/products.$productId";
import { callTrpc } from "~/utils/trpc.server";
import { redirect } from "react-router";
import { useState } from "react";
import { VariantSelector } from "~/components/product/VariantSelector";
import { QuantitySelector } from "~/components/product/QuantitySelector";
import { StockStatus } from "~/components/product/StockStatus";
import { NotifyMeForm } from "~/components/product/NotifyMeForm";
import { RelatedProducts } from "~/components/product/RelatedProducts";
import { CartIcon } from "~/components/cart/CartIcon";
import { useCart } from "~/utils/cart";
import { useWishlist } from "~/utils/wishlist";
import type { ProductVariant } from "~/db/schema";

export const meta: MetaFunction<typeof loader> = ({ data }: any) => {
  const product = (data as any)?.product;
  return [
    { title: `${product?.name || "Product"} - VapeHub` },
    { name: "description", content: product?.description || "Shop premium vape products at VapeHub." },
  ];
};

export async function loader({ request, params }: Route.LoaderArgs) {
  if (!params.productId) {
    return redirect("/products");
  }

  const caller = await callTrpc(request);

  try {
    const [productResult, variantsResult, relatedResult] = await Promise.all([
      caller.product.getProductCardProps({ productId: params.productId }),
      caller.product.getProductVariants({ productId: params.productId }),
      caller.product.getRelatedProducts({ productId: params.productId, limit: 6 })
    ]);

    // Track product view (fire and forget, don't block page load)
    try {
      await caller.dashboard.trackProductView({ productId: params.productId });
    } catch (e) {
      // Silently fail - view tracking shouldn't block page load
      console.debug('Failed to track product view:', e);
    }

    return {
      product: productResult.product,
      variants: variantsResult.variants,
      relatedProducts: relatedResult.products
    };
  } catch (error) {
    return redirect("/products");
  }
}

export default function ProductDetailPage({ loaderData }: Route.ComponentProps) {
  const product = loaderData.product;
  const variants = loaderData.variants as ProductVariant[];
  const relatedProducts = loaderData.relatedProducts;
  const cart = useCart();
  const wishlist = useWishlist();

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    variants.length > 0 ? variants[0] : null
  );
  const [quantity, setQuantity] = useState(1);
  const [isInWishlist, setIsInWishlist] = useState(false);

  // Calculate display price
  const basePrice = product.isOnSale && product.salePrice ? parseFloat(product.salePrice) : parseFloat(product.price);
  const variantModifier = selectedVariant ? parseFloat(selectedVariant.priceModifier || '0') : 0;
  const finalPrice = (basePrice + variantModifier).toFixed(2);
  const originalPrice = product.isOnSale ? parseFloat(product.price) : null;

  // For e-liquids, force variant selection
  const requiresVariant = variants.length > 0;
  const variantNotSelected = requiresVariant && !selectedVariant;

  // Get stock from variant or fallback to product
  const stockInventory = selectedVariant ? selectedVariant.inventory : product.inventory;
  const isOutOfStock = stockInventory === 0;
  // Can add to cart if: not out of stock AND (no variants required OR variant is selected)
  const canAddToCart = !isOutOfStock && (!requiresVariant || selectedVariant !== null);

  const handleAddToCart = async () => {
    if (!canAddToCart) return;
    await cart.addToCart(product.id, selectedVariant?.id, quantity);
    setQuantity(1);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold">VapeHub</span>
            </Link>

            <div className="flex items-center gap-3">
              <CartIcon />
              <Link to="/products">
                <Button variant="ghost" size="sm">
                  <ChevronLeft className="w-4 h-4 mr-2" />
                  Back to Products
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-2 gap-12">
          {/* Product Image */}
          <div>
            <div className="relative rounded-xl overflow-hidden bg-slate-900 aspect-square">
              <img
                src={product.thumbnailUrl}
                alt={product.name}
                className="w-full h-full object-cover"
              />

              {/* Badges */}
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                {product.isOnSale && (
                  <Badge className="bg-red-500/90 text-white border-0">Sale</Badge>
                )}
                {product.isNewArrival && (
                  <Badge className="bg-cyan-500/90 text-white border-0">New</Badge>
                )}
                {product.inventory === 0 && !selectedVariant && (
                  <Badge className="bg-slate-500/90 text-white border-0">Out of Stock</Badge>
                )}
                {isOutOfStock && selectedVariant && (
                  <Badge className="bg-slate-500/90 text-white border-0">Out of Stock</Badge>
                )}
              </div>
            </div>
          </div>

          {/* Product Details */}
          <div className="flex flex-col justify-between">
            <div>
              <h1 className="text-4xl font-bold mb-4">{product.name}</h1>

              {/* Price */}
              <div className="flex items-center gap-3 mb-6">
                <span className="text-4xl font-bold text-cyan-400">${finalPrice}</span>
                {originalPrice && originalPrice !== parseFloat(finalPrice) && (
                  <span className="text-2xl text-muted-foreground line-through">
                    ${originalPrice.toFixed(2)}
                  </span>
                )}
              </div>

              {/* Category */}
              {product.category && (
                <div className="mb-6">
                  <Link
                    to={`/products?category=${product.category}`}
                    className="text-cyan-400 hover:text-cyan-300 transition-colors"
                  >
                    {product.category}
                  </Link>
                </div>
              )}

              {/* Description */}
              {product.description && (
                <div className="mb-8">
                  <h2 className="text-xl font-semibold mb-3">About this product</h2>
                  <p className="text-muted-foreground leading-relaxed">
                    {product.description}
                  </p>
                </div>
              )}

              {/* Variant Selection */}
              {variants.length > 0 && (
                <div className="mb-8 p-6 bg-slate-800/30 border border-slate-700/50 rounded-lg">
                  <VariantSelector
                    variants={variants}
                    selectedVariant={selectedVariant}
                    onVariantChange={setSelectedVariant}
                    priceBase={product.price}
                  />
                </div>
              )}

              {/* Stock Status */}
              <div className="mb-8">
                <StockStatus inventory={stockInventory} showQuantity={true} />
              </div>

              {/* Out of Stock Notify Form */}
              {isOutOfStock && selectedVariant && (
                <div className="mb-8">
                  <NotifyMeForm productId={product.id} variantId={selectedVariant?.id} />
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              {!isOutOfStock ? (
                <>
                  {/* Quantity Selector */}
                  <div className="mb-4">
                    <QuantitySelector
                      quantity={quantity}
                      onQuantityChange={setQuantity}
                      max={stockInventory}
                      disabled={variantNotSelected}
                    />
                  </div>

                  <Button
                    size="lg"
                    className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
                    disabled={variantNotSelected || !canAddToCart}
                    onClick={handleAddToCart}
                  >
                    <ShoppingCart className="w-5 h-5 mr-2" />
                    {variantNotSelected ? 'Select an option' : 'Add to Cart'}
                  </Button>
                </>
              ) : (
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full border-slate-600 text-slate-400 cursor-not-allowed"
                  disabled
                >
                  Out of Stock
                </Button>
              )}

              <Button
                size="lg"
                variant={isInWishlist ? 'default' : 'outline'}
                className={isInWishlist ? 'w-full border-pink-500/50' : 'w-full border-white/20 hover:bg-white/10'}
                onClick={async () => {
                  if (isInWishlist) {
                    await wishlist.removeFromWishlist(product.id);
                  } else {
                    await wishlist.addToWishlist(product.id);
                  }
                  setIsInWishlist(!isInWishlist);
                }}
              >
                <Heart className={`w-5 h-5 mr-2 ${isInWishlist ? 'fill-current' : ''}`} />
                {isInWishlist ? 'Saved to Wishlist' : 'Add to Wishlist'}
              </Button>

              <Link to="/products" className="block">
                <Button size="lg" variant="outline" className="w-full border-white/20 hover:bg-white/10">
                  Continue Shopping
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Related Products Section */}
        {relatedProducts && relatedProducts.length > 0 && (
          <div className="mt-16">
            <RelatedProducts products={relatedProducts} />
          </div>
        )}
      </div>
    </div>
  );
}
