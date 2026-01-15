import type { MetaFunction } from "react-router";
import { Link, useSearchParams, useNavigate } from "react-router";
import { useEffect, useState } from "react";
import { ProductCard } from "~/components/landing/ProductCard";
import { ProductSearch } from "~/components/products/ProductSearch";
import { ProductFilters, type FilterState } from "~/components/products/ProductFilters";
import { ActiveFilters } from "~/components/products/ActiveFilters";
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

  // Extract all search params
  const query = url.searchParams.get("q") || "";
  const category = url.searchParams.get("category") || undefined;
  const priceMinStr = url.searchParams.get("priceMin");
  const priceMaxStr = url.searchParams.get("priceMax");
  const brand = url.searchParams.get("brand") || undefined;
  const inStockStr = url.searchParams.get("inStock");

  const priceMin = priceMinStr ? parseFloat(priceMinStr) : undefined;
  const priceMax = priceMaxStr ? parseFloat(priceMaxStr) : undefined;
  const inStock = inStockStr === "true";

  // Get products based on search/filter params
  const result = await caller.product.searchAndFilterProducts({
    query: query || undefined,
    category,
    priceMin,
    priceMax,
    brand,
    inStock: inStock ? true : undefined
  });

  const categoriesResult = await caller.product.getCategories();
  const filterOptionsResult = await caller.product.getFilterOptions();

  return {
    products: result.products,
    categories: categoriesResult.categories,
    filterOptions: filterOptionsResult,
    searchQuery: query,
    selectedCategory: category
  };
}

export default function ProductsPage({ loaderData }: Route.ComponentProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [filters, setFilters] = useState<FilterState>({
    category: searchParams.get("category") || undefined,
    priceMin: searchParams.get("priceMin") ? parseFloat(searchParams.get("priceMin")!) : undefined,
    priceMax: searchParams.get("priceMax") ? parseFloat(searchParams.get("priceMax")!) : undefined,
    brand: searchParams.get("brand") || undefined,
    inStock: searchParams.get("inStock") === "true"
  });

  const handleSearch = (query: string) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (filters.category) params.set("category", filters.category);
    if (filters.priceMin !== undefined) params.set("priceMin", filters.priceMin.toString());
    if (filters.priceMax !== undefined) params.set("priceMax", filters.priceMax.toString());
    if (filters.brand) params.set("brand", filters.brand);
    if (filters.inStock) params.set("inStock", "true");

    navigate(`/products?${params.toString()}`);
  };

  const handleFiltersChange = (newFilters: FilterState) => {
    setFilters(newFilters);
    const params = new URLSearchParams();

    const query = searchParams.get("q");
    if (query) params.set("q", query);
    if (newFilters.category) params.set("category", newFilters.category);
    if (newFilters.priceMin !== undefined) params.set("priceMin", newFilters.priceMin.toString());
    if (newFilters.priceMax !== undefined) params.set("priceMax", newFilters.priceMax.toString());
    if (newFilters.brand) params.set("brand", newFilters.brand);
    if (newFilters.inStock) params.set("inStock", "true");

    navigate(`/products?${params.toString()}`);
  };

  const handleRemoveFilter = (filterKey: keyof FilterState) => {
    const newFilters = { ...filters, [filterKey]: undefined };
    handleFiltersChange(newFilters);
  };

  const hasActiveFilters = Object.values(filters).some(v => v !== undefined) || !!searchParams.get("q");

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
          {/* Sidebar - Filters */}
          <aside className="w-full lg:w-64 flex-shrink-0">
            <div className="sticky top-20">
              <ProductFilters
                onFiltersChange={handleFiltersChange}
                filterOptions={loaderData.filterOptions}
                categories={loaderData.categories}
                initialFilters={filters}
              />
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1">
            {/* Search Bar */}
            <ProductSearch
              onSearch={handleSearch}
              initialQuery={searchParams.get("q") || ""}
            />

            {/* Active Filters Display */}
            {hasActiveFilters && (
              <ActiveFilters
                filters={filters}
                onRemoveFilter={handleRemoveFilter}
                productCount={loaderData.products.length}
                categories={loaderData.categories}
              />
            )}

            {/* Products Header */}
            <div className="mb-8">
              <h1 className="text-4xl font-bold mb-2">
                {searchParams.get("q") && `Search Results for "${searchParams.get("q")}"`}
                {!searchParams.get("q") && filters.category
                  ? loaderData.categories.find((c) => c.slug === filters.category)?.name || "Products"
                  : !searchParams.get("q") && "All Products"}
              </h1>
            </div>

            {/* Products Grid or Empty State */}
            {loaderData.products.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-4">No products found matching your criteria.</p>
                <p className="text-sm text-slate-400 mb-6">Try adjusting your search terms or filters.</p>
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
