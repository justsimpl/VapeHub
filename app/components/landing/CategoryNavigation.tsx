import { Link } from "react-router";
import { type Category } from "~/db/schema";
import { ArrowRight } from "lucide-react";
import { Skeleton } from "~/components/ui/skeleton";

interface CategoryNavigationProps {
  categories: Category[];
  isLoading?: boolean;
}

export function CategoryNavigation({ categories, isLoading }: CategoryNavigationProps) {
  if (isLoading) {
    return (
      <section className="py-16 md:py-24 border-b border-border/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
              Shop by Category
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Explore our premium collection of vape products
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="w-full h-48 rounded-xl" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (categories.length === 0) {
    return null;
  }

  return (
    <section className="py-16 md:py-24 border-b border-border/50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
            Shop by Category
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Explore our premium collection of vape products
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((category) => (
            <Link
              key={category.id}
              to={`/products?category=${category.slug}`}
              className="group"
            >
              <div className="relative p-6 rounded-xl bg-gradient-to-br from-slate-800/50 to-slate-900/50 border border-white/10 hover:border-cyan-500/50 transition-all duration-300 hover:shadow-lg hover:shadow-cyan-500/20 overflow-hidden cursor-pointer h-full flex flex-col justify-between">
                {/* Background Image */}
                <div className="absolute inset-0 opacity-20 group-hover:opacity-40 transition-opacity">
                  <img
                    src={category.imageUrl || "https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop"}
                    alt={category.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                </div>

                {/* Content */}
                <div className="relative z-10">
                  <h3 className="text-xl font-semibold mb-2 group-hover:text-cyan-400 transition-colors">
                    {category.name}
                  </h3>
                  {category.description && (
                    <p className="text-sm text-slate-300 line-clamp-2 mb-4">
                      {category.description}
                    </p>
                  )}
                  <div className="flex items-center gap-2 text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-sm font-medium">Browse</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
