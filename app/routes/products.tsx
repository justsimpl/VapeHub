import type { MetaFunction } from "react-router";
import { Link, useSearchParams } from "react-router";
import { ProductCard } from "~/components/landing/ProductCard";
import { Button } from "~/components/ui/button";
import { ChevronLeft, Zap } from "lucide-react";
import type { Route } from "./+types/products";
import { callTrpc } from "~/utils/trpc.server";

export const meta: MetaFunction = () => {
  return [
    { title: "Shop Products - VapeHub" },
    { name: "description", content: "Browse our full selection of vape products, disposables, mods, e-liquids, and accessories." },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const url = new URL(request.url);
  const category = url.searchParams.get("category");

  let products;
  if (category) {
    const result = await caller.product.getProductsByCategory({ slug: category });
    products = result.products;
  } else {
    const result = await caller.product.getProductsPageProps();
    products = result.products;
  }

  const categoriesResult = await caller.product.getCategories();

  return {
    products,
    categories: categoriesResult.categories,
    selectedCategory: category,
  };
}

export default function ProductsPage({ loaderData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams();
  const selectedCategory = searchParams.get("category");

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

            <Link to="/">
              <Button variant="ghost" size="sm">
                <ChevronLeft className="w-4 h-4 mr-2" />
                Back to Home
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar - Categories Filter */}
          <aside className="w-full lg:w-64 flex-shrink-0">
            <div className="sticky top-20 space-y-4">
              <h2 className="text-xl font-bold">Categories</h2>

              <Link
                to="/products"
                className={`block px-4 py-2 rounded-lg transition-colors ${
                  !selectedCategory
                    ? "bg-cyan-500/20 border border-cyan-500/50 text-cyan-400"
                    : "hover:bg-slate-800/50"
                }`}
              >
                All Products
              </Link>

              {loaderData.categories.map((category) => (
                <Link
                  key={category.id}
                  to={`/products?category=${category.slug}`}
                  className={`block px-4 py-2 rounded-lg transition-colors ${
                    selectedCategory === category.slug
                      ? "bg-cyan-500/20 border border-cyan-500/50 text-cyan-400"
                      : "hover:bg-slate-800/50"
                  }`}
                >
                  {category.name}
                </Link>
              ))}
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1">
            <div className="mb-8">
              <h1 className="text-4xl font-bold mb-2">
                {selectedCategory
                  ? loaderData.categories.find((c) => c.slug === selectedCategory)?.name ||
                    "Products"
                  : "All Products"}
              </h1>
              <p className="text-muted-foreground">
                {loaderData.products.length} product{loaderData.products.length !== 1 ? "s" : ""} available
              </p>
            </div>

            {loaderData.products.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-4">No products found in this category.</p>
                <Link to="/products">
                  <Button>Browse all products</Button>
                </Link>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {loaderData.products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
