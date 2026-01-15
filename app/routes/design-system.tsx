import type { MetaFunction } from "react-router";
import { Link } from "react-router";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { Badge } from "~/components/ui/badge";
import {
  ArrowLeft,
  ShoppingCart,
  Truck,
  Store,
  Shield,
  Star,
  Check,
  X,
  AlertTriangle,
  Info
} from "lucide-react";

export const meta: MetaFunction = () => {
  return [
    { title: "Design System | VapeHub" },
    { name: "description", content: "VapeHub component library and design system showcase" },
  ];
};

export default function DesignSystem() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="h-4 w-4" />
              <span className="text-sm">Back to Home</span>
            </Link>
          </div>
          <h1 className="text-lg font-semibold">VapeHub Design System</h1>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12 space-y-16">
        {/* Color Palette */}
        <section>
          <h2 className="text-2xl font-bold tracking-tight mb-6">Color Palette</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {/* Brand Colors */}
            <ColorSwatch name="Primary" color="bg-primary" textColor="text-primary-foreground" hex="#6B21A8" />
            <ColorSwatch name="Secondary" color="bg-secondary" textColor="text-secondary-foreground" hex="#06B6D4" />
            <ColorSwatch name="Accent" color="bg-accent" textColor="text-accent-foreground" hex="#EC4899" />

            {/* Background Colors */}
            <ColorSwatch name="Background" color="bg-background" textColor="text-foreground" hex="#0F172A" border />
            <ColorSwatch name="Card" color="bg-card" textColor="text-card-foreground" hex="#131C2E" border />
            <ColorSwatch name="Muted" color="bg-muted" textColor="text-muted-foreground" hex="#1E293B" />

            {/* Semantic Colors */}
            <ColorSwatch name="Destructive" color="bg-destructive" textColor="text-destructive-foreground" hex="#EF4444" />
            <ColorSwatch name="Success" color="bg-emerald-500" textColor="text-white" hex="#10B981" />
            <ColorSwatch name="Warning" color="bg-amber-500" textColor="text-black" hex="#F59E0B" />

            {/* Gradient Preview */}
            <div className="col-span-2 md:col-span-4 lg:col-span-3">
              <div className="h-24 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 flex items-center justify-center">
                <span className="text-white font-semibold">Primary Gradient</span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">from-purple-600 to-cyan-600</p>
            </div>
            <div className="col-span-2 md:col-span-4 lg:col-span-3">
              <div className="h-24 rounded-xl bg-gradient-to-br from-purple-900/50 via-slate-900 to-cyan-900/30 border border-slate-700/50 flex items-center justify-center">
                <span className="text-white font-semibold">Hero Gradient</span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">from-purple-900/50 via-slate-900 to-cyan-900/30</p>
            </div>
          </div>
        </section>

        {/* Typography */}
        <section>
          <h2 className="text-2xl font-bold tracking-tight mb-6">Typography</h2>
          <div className="space-y-6 p-6 rounded-xl border border-border/50 bg-card/30">
            <div>
              <span className="text-xs text-muted-foreground uppercase tracking-wider">Display</span>
              <h1 className="text-5xl font-bold tracking-tight text-gradient">Premium Vape Products</h1>
            </div>
            <div>
              <span className="text-xs text-muted-foreground uppercase tracking-wider">Heading 1</span>
              <h1 className="text-4xl font-bold tracking-tight">VapeHub E-Commerce</h1>
            </div>
            <div>
              <span className="text-xs text-muted-foreground uppercase tracking-wider">Heading 2</span>
              <h2 className="text-3xl font-bold tracking-tight">Featured Products</h2>
            </div>
            <div>
              <span className="text-xs text-muted-foreground uppercase tracking-wider">Heading 3</span>
              <h3 className="text-2xl font-semibold">Product Categories</h3>
            </div>
            <div>
              <span className="text-xs text-muted-foreground uppercase tracking-wider">Body</span>
              <p className="text-base text-slate-300">
                Discover our premium selection of vape products. We offer fast shipping,
                free store pickup, and on-demand delivery in the Dallas area.
              </p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground uppercase tracking-wider">Small / Muted</span>
              <p className="text-sm text-muted-foreground">
                Must be 21+ to purchase. Age verification required at checkout.
              </p>
            </div>
          </div>
        </section>

        {/* Buttons */}
        <section>
          <h2 className="text-2xl font-bold tracking-tight mb-6">Buttons</h2>
          <div className="space-y-6">
            <div className="flex flex-wrap gap-4 items-center">
              <Button className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500">
                Primary Gradient
              </Button>
              <Button>Default Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Destructive</Button>
            </div>
            <div className="flex flex-wrap gap-4 items-center">
              <Button size="lg" className="bg-gradient-to-r from-purple-600 to-cyan-600">
                <ShoppingCart className="mr-2 h-5 w-5" />
                Add to Cart
              </Button>
              <Button size="lg" variant="outline" className="border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/10">
                <Truck className="mr-2 h-5 w-5" />
                Track Order
              </Button>
              <Button size="lg" variant="outline" className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10">
                <Store className="mr-2 h-5 w-5" />
                Store Pickup
              </Button>
            </div>
            <div className="flex flex-wrap gap-4 items-center">
              <Button size="sm">Small</Button>
              <Button size="default">Default</Button>
              <Button size="lg">Large</Button>
              <Button disabled>Disabled</Button>
            </div>
          </div>
        </section>

        {/* Form Inputs */}
        <section>
          <h2 className="text-2xl font-bold tracking-tight mb-6">Form Inputs</h2>
          <div className="grid md:grid-cols-2 gap-6 p-6 rounded-xl border border-border/50 bg-card/30">
            <div className="space-y-2">
              <label className="text-sm font-medium">Default Input</label>
              <Input placeholder="Enter your email" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">With Value</label>
              <Input defaultValue="customer@example.com" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Password</label>
              <Input type="password" placeholder="Enter password" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Search</label>
              <Input type="search" placeholder="Search products..." />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Disabled</label>
              <Input disabled placeholder="Disabled input" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-destructive">Error State</label>
              <Input className="border-destructive focus-visible:ring-destructive" defaultValue="invalid@" />
              <p className="text-xs text-destructive">Please enter a valid email address</p>
            </div>
          </div>
        </section>

        {/* Cards */}
        <section>
          <h2 className="text-2xl font-bold tracking-tight mb-6">Cards</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {/* Product Card */}
            <Card className="bg-card/50 backdrop-blur border-border/50 overflow-hidden group">
              <div className="aspect-square bg-gradient-to-br from-purple-900/30 to-cyan-900/30 flex items-center justify-center">
                <div className="w-24 h-24 rounded-full bg-gradient-to-r from-purple-500 to-cyan-500 opacity-50 group-hover:opacity-70 transition-opacity" />
              </div>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Disposable Vape</CardTitle>
                <CardDescription>5000 Puffs - Multiple Flavors</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold text-cyan-400">$24.99</span>
                  <Button size="sm" className="bg-gradient-to-r from-purple-600 to-cyan-600">
                    <ShoppingCart className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Glass Card */}
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-cyan-400" />
                  Glass Morphism
                </CardTitle>
                <CardDescription>Frosted glass effect with backdrop blur</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-300">
                  Use for overlay content and premium UI elements.
                </p>
              </CardContent>
            </Card>

            {/* Feature Card */}
            <Card className="bg-gradient-to-br from-purple-900/50 to-cyan-900/30 border-purple-500/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-amber-400" />
                  Featured
                </CardTitle>
                <CardDescription className="text-slate-400">Highlighted content card</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-300">
                  Use gradient backgrounds for featured or promotional content.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Badges */}
        <section>
          <h2 className="text-2xl font-bold tracking-tight mb-6">Badges</h2>
          <div className="flex flex-wrap gap-3">
            <Badge>Default</Badge>
            <Badge variant="secondary">Secondary</Badge>
            <Badge variant="outline">Outline</Badge>
            <Badge variant="destructive">Out of Stock</Badge>
            <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
              <Check className="h-3 w-3 mr-1" />
              In Stock
            </Badge>
            <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
              <AlertTriangle className="h-3 w-3 mr-1" />
              Low Stock
            </Badge>
            <Badge className="bg-cyan-500/20 text-cyan-400 border-cyan-500/30">
              <Truck className="h-3 w-3 mr-1" />
              Free Shipping
            </Badge>
            <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
              <Star className="h-3 w-3 mr-1" />
              Best Seller
            </Badge>
            <Badge className="bg-pink-500/20 text-pink-400 border-pink-500/30">
              New Arrival
            </Badge>
            <Badge className="bg-gradient-to-r from-purple-600 to-cyan-600 text-white border-0">
              21+ Only
            </Badge>
          </div>
        </section>

        {/* Glow Effects */}
        <section>
          <h2 className="text-2xl font-bold tracking-tight mb-6">Glow Effects</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl bg-slate-800/50 border border-slate-700/50 glow-cyan text-center">
              <p className="font-semibold text-cyan-400">Cyan Glow</p>
              <code className="text-xs text-muted-foreground">.glow-cyan</code>
            </div>
            <div className="p-6 rounded-xl bg-slate-800/50 border border-slate-700/50 glow-purple text-center">
              <p className="font-semibold text-purple-400">Purple Glow</p>
              <code className="text-xs text-muted-foreground">.glow-purple</code>
            </div>
            <div className="p-6 rounded-xl bg-slate-800/50 border border-slate-700/50 glow-pink text-center">
              <p className="font-semibold text-pink-400">Pink Glow</p>
              <code className="text-xs text-muted-foreground">.glow-pink</code>
            </div>
          </div>
        </section>

        {/* Status Messages */}
        <section>
          <h2 className="text-2xl font-bold tracking-tight mb-6">Status Messages</h2>
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <Check className="h-5 w-5 text-emerald-400 mt-0.5" />
              <div>
                <p className="font-medium text-emerald-400">Order Confirmed</p>
                <p className="text-sm text-slate-400">Your order #12345 has been placed successfully.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <AlertTriangle className="h-5 w-5 text-amber-400 mt-0.5" />
              <div>
                <p className="font-medium text-amber-400">Age Verification Required</p>
                <p className="text-sm text-slate-400">You must be 21 or older to complete this purchase.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/20">
              <X className="h-5 w-5 text-destructive mt-0.5" />
              <div>
                <p className="font-medium text-destructive">Payment Failed</p>
                <p className="text-sm text-slate-400">Your card was declined. Please try a different payment method.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
              <Info className="h-5 w-5 text-cyan-400 mt-0.5" />
              <div>
                <p className="font-medium text-cyan-400">Free Delivery Available</p>
                <p className="text-sm text-slate-400">Orders over $50 qualify for free same-day delivery in Dallas.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/50 mt-16 py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>VapeHub Design System - Internal Reference Only</p>
          <p className="mt-2">Must be 21+ to purchase vape products. Please vape responsibly.</p>
        </div>
      </footer>
    </div>
  );
}

function ColorSwatch({
  name,
  color,
  textColor,
  hex,
  border = false
}: {
  name: string;
  color: string;
  textColor: string;
  hex: string;
  border?: boolean;
}) {
  return (
    <div className="space-y-2">
      <div
        className={`h-20 rounded-lg ${color} ${textColor} ${border ? 'border border-border' : ''} flex items-center justify-center text-sm font-medium`}
      >
        {name}
      </div>
      <div className="text-xs text-muted-foreground">
        <p className="font-mono">{hex}</p>
      </div>
    </div>
  );
}
