import type { MetaFunction } from "react-router";
import { Link, useParams } from "react-router";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { ChevronLeft, ShoppingCart, Zap } from "lucide-react";
import type { Route } from "./+types/products.$productId";
import { callTrpc } from "~/utils/trpc.server";
import { redirect } from "react-router";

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
    const result = await caller.product.getProductCardProps({ productId: params.productId });
    return { product: result.product };
  } catch (error) {
    return redirect("/products");
  }
}

export default function ProductDetailPage({ loaderData }: Route.ComponentProps) {
  const product = loaderData.product;
  const displayPrice = product.isOnSale && product.salePrice ? product.salePrice : product.price;
  const originalPrice = product.isOnSale ? product.price : null;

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

            <Link to="/products">
              <Button variant="ghost" size="sm">
                <ChevronLeft className="w-4 h-4 mr-2" />
                Back to Products
              </Button>
            </Link>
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
                {product.inventory === 0 && (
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
                <span className="text-4xl font-bold text-cyan-400">${displayPrice}</span>
                {originalPrice && originalPrice !== displayPrice && (
                  <span className="text-2xl text-muted-foreground line-through">
                    ${originalPrice}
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

              {/* Stock Status */}
              {product.inventory > 0 ? (
                <div className="mb-6">
                  <p className="text-emerald-400">
                    ✓ In stock ({product.inventory} available)
                  </p>
                </div>
              ) : (
                <div className="mb-6">
                  <p className="text-red-400">Currently out of stock</p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button
                size="lg"
                className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
                disabled={product.inventory === 0}
              >
                <ShoppingCart className="w-5 h-5 mr-2" />
                Add to Cart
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
        <div className="mt-16">
          <h2 className="text-2xl font-bold mb-8">Similar Products</h2>
          <div className="text-center text-muted-foreground">
            <p>Related products will be shown here</p>
          </div>
        </div>
      </div>
    </div>
  );
}
