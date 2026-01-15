import type { MetaFunction } from "react-router";
import { Link } from "react-router";
import { useAuth } from "~/utils/auth";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { FeaturedProducts } from "~/components/landing/FeaturedProducts";
import { CategoryNavigation } from "~/components/landing/CategoryNavigation";
import { DeliveryOptions } from "~/components/landing/DeliveryOptions";
import {
  Zap,
  Shield,
  Clock,
  Truck,
  ChevronRight,
  Star
} from "lucide-react";
import type { Route } from "./+types/home";
import { callTrpc } from "~/utils/trpc.server";

export const meta: MetaFunction = () => {
  return [
    { title: "VapeHub - Premium Vape Products | Shipping, Pickup & Delivery" },
    { name: "description", content: "Shop premium vape products with fast shipping, free store pickup, and same-day delivery in Dallas. Must be 21+ to purchase." },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const [featuredData, categoriesData] = await Promise.all([
    caller.product.getFeaturedProducts(),
    caller.product.getCategories()
  ]);
  return {
    products: featuredData.products,
    categories: categoriesData.categories
  };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { isLoaded, isSignedIn, user, signOut } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold">VapeHub</span>
            </Link>

            {/* Auth Buttons */}
            <div className="flex items-center gap-3">
              {isLoaded && (
                <>
                  {isSignedIn ? (
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-muted-foreground hidden sm:inline">{user?.email}</span>
                      <Link to="/dashboard">
                        <Button variant="outline" size="sm">
                          Dashboard
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => signOut()}
                      >
                        Sign out
                      </Button>
                    </div>
                  ) : (
                    <>
                      <Link to="/login">
                        <Button variant="ghost" size="sm">
                          Log in
                        </Button>
                      </Link>
                      <Link to="/signup">
                        <Button size="sm" className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500">
                          Sign up
                        </Button>
                      </Link>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Background Gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/50 via-slate-900 to-cyan-900/30" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-600/20 via-transparent to-transparent" />

        <div className="relative container mx-auto px-4 py-24 md:py-32">
          <div className="max-w-3xl">
            {/* Age Badge */}
            <Badge className="bg-gradient-to-r from-purple-600 to-cyan-600 text-white border-0 mb-6">
              <Shield className="w-3 h-3 mr-1" />
              21+ Only - Age Verified
            </Badge>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
              <span className="text-gradient">Premium Vape Products</span>
              <br />
              <span className="text-foreground">Delivered Your Way</span>
            </h1>

            <p className="text-lg md:text-xl text-slate-300 mb-8 max-w-2xl">
              Shop the finest selection of disposables, mods, and e-liquids.
              Get fast shipping, free store pickup, or same-day delivery in the Dallas area.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/signup">
                <Button size="lg" className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 w-full sm:w-auto">
                  Start Shopping
                  <ChevronRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline" className="border-white/20 hover:bg-white/10 w-full sm:w-auto">
                  Sign In to Your Account
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Delivery Options */}
      <DeliveryOptions />

      {/* Featured Products */}
      <FeaturedProducts products={loaderData.products} />

      {/* Product Categories */}
      <CategoryNavigation categories={loaderData.categories} />

      {/* Value Props */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <ValueProp
              icon={Shield}
              title="Age Verified"
              description="All customers verified 21+ through AgeChecker.net"
            />
            <ValueProp
              icon={Star}
              title="Premium Quality"
              description="Only authentic products from trusted brands"
            />
            <ValueProp
              icon={Clock}
              title="Fast Fulfillment"
              description="Same-day processing on all orders"
            />
            <ValueProp
              icon={Truck}
              title="Free Shipping"
              description="On orders over $75 within the US"
            />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-gradient-to-br from-purple-900/50 via-slate-900 to-cyan-900/30 border-t border-border/50">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
            Ready to Get Started?
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto mb-8">
            Create an account to browse products, save favorites, and track your orders.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/signup">
              <Button size="lg" className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500">
                Create Account
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="outline" className="border-white/20 hover:bg-white/10">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold">VapeHub</span>
            </div>
            <div className="text-center md:text-right">
              <p className="text-sm text-muted-foreground">
                Must be 21+ to purchase. Please vape responsibly.
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Age verification required at checkout.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

function ValueProp({
  icon: Icon,
  title,
  description
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="text-center">
      <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-600/20 to-cyan-600/20 flex items-center justify-center mx-auto mb-4">
        <Icon className="w-6 h-6 text-cyan-400" />
      </div>
      <h3 className="font-semibold mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
