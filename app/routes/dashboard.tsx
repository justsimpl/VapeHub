import { redirect } from 'react-router';
import { callTrpc } from '~/utils/trpc.server';
import { AppSidebar } from '~/components/app-sidebar';
import { SiteHeader } from '~/components/site-header';
import { SidebarInset, SidebarProvider } from '~/components/ui/sidebar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Badge } from '~/components/ui/badge';
import {
  ShoppingBag,
  Heart,
  MapPin,
  CreditCard,
  Clock,
  Package,
  ArrowRight
} from 'lucide-react';
import type { Route } from './+types/dashboard';

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { isSignedIn, user } = await caller.auth.me();

  if (!isSignedIn) {
    return redirect('/login');
  }

  // Check verification status
  const { emailVerified, ageVerified } = await caller.auth.getVerificationStatus();

  // Redirect if not verified
  if (!emailVerified) {
    return redirect('/verify-email');
  }

  if (!ageVerified) {
    return redirect('/age-verify');
  }

  return { user };
}

export default function Dashboard({ loaderData }: Route.ComponentProps) {
  const user = loaderData.user;

  return (
    <SidebarProvider
      style={{
        "--sidebar-width": "16rem",
        "--header-height": "3.5rem",
      } as React.CSSProperties}
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader title="Dashboard" />
        <div className="flex flex-1 flex-col gap-6 p-6">
          {/* Welcome Section */}
          <div className="rounded-xl bg-gradient-to-br from-purple-900/50 via-card to-cyan-900/30 border border-border/50 p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight mb-1">
                  Welcome back!
                </h1>
                <p className="text-muted-foreground">
                  {user?.email}
                </p>
              </div>
              <Badge className="bg-gradient-to-r from-purple-600 to-cyan-600 text-white border-0 w-fit">
                Member
              </Badge>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Orders"
              value="0"
              description="Total orders placed"
              icon={ShoppingBag}
              iconColor="text-cyan-400"
              iconBg="bg-cyan-500/20"
            />
            <StatCard
              title="Wishlist"
              value="0"
              description="Saved items"
              icon={Heart}
              iconColor="text-pink-400"
              iconBg="bg-pink-500/20"
            />
            <StatCard
              title="Addresses"
              value="0"
              description="Saved addresses"
              icon={MapPin}
              iconColor="text-purple-400"
              iconBg="bg-purple-500/20"
            />
            <StatCard
              title="Payments"
              value="0"
              description="Saved methods"
              icon={CreditCard}
              iconColor="text-amber-400"
              iconBg="bg-amber-500/20"
            />
          </div>

          {/* Content Grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Recent Orders */}
            <Card className="bg-card/50 border-border/50">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Package className="h-5 w-5 text-cyan-400" />
                    Recent Orders
                  </CardTitle>
                  <CardDescription>Your latest purchases</CardDescription>
                </div>
                <a href="#" className="text-sm text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
                  View all <ArrowRight className="h-3 w-3" />
                </a>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                    <Package className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">No orders yet</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Start shopping to see your orders here
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Recently Viewed */}
            <Card className="bg-card/50 border-border/50">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Clock className="h-5 w-5 text-purple-400" />
                    Recently Viewed
                  </CardTitle>
                  <CardDescription>Products you looked at</CardDescription>
                </div>
                <a href="#" className="text-sm text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
                  View all <ArrowRight className="h-3 w-3" />
                </a>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                    <Clock className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">No recent views</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Browse products to see your history
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Wishlist Preview */}
            <Card className="bg-card/50 border-border/50">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Heart className="h-5 w-5 text-pink-400" />
                    Wishlist
                  </CardTitle>
                  <CardDescription>Items you want to buy</CardDescription>
                </div>
                <a href="#" className="text-sm text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
                  View all <ArrowRight className="h-3 w-3" />
                </a>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                    <Heart className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">Wishlist is empty</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Save products for later
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Saved Addresses */}
            <Card className="bg-card/50 border-border/50">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-emerald-400" />
                    Addresses
                  </CardTitle>
                  <CardDescription>Manage delivery addresses</CardDescription>
                </div>
                <a href="#" className="text-sm text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
                  Manage <ArrowRight className="h-3 w-3" />
                </a>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                    <MapPin className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">No addresses saved</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Add an address for faster checkout
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconColor,
  iconBg
}: {
  title: string;
  value: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  iconBg: string;
}) {
  return (
    <Card className="bg-card/50 border-border/50">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg ${iconBg} flex items-center justify-center`}>
            <Icon className={`h-5 w-5 ${iconColor}`} />
          </div>
          <div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
