import { Badge } from "~/components/ui/badge";
import {
  Truck,
  Store,
  MapPin,
} from "lucide-react";

export function DeliveryOptions() {
  return (
    <section className="py-16 md:py-24 border-b border-border/50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
            Three Ways to Get Your Order
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Choose the fulfillment option that works best for you
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Shipping */}
          <div className="p-6 rounded-xl bg-card/50 border border-border/50 hover:border-cyan-500/50 transition-colors group">
            <div className="w-12 h-12 rounded-lg bg-cyan-500/20 flex items-center justify-center mb-4 group-hover:shadow-lg group-hover:shadow-cyan-500/30 transition-shadow">
              <Truck className="w-6 h-6 text-cyan-400" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Fast Shipping</h3>
            <p className="text-muted-foreground mb-4">
              USPS, UPS, and FedEx options available. Free shipping on orders over $75.
            </p>
            <Badge variant="outline" className="border-cyan-500/30 text-cyan-400">
              2-5 Business Days
            </Badge>
          </div>

          {/* Store Pickup */}
          <div className="p-6 rounded-xl bg-card/50 border border-border/50 hover:border-purple-500/50 transition-colors group">
            <div className="w-12 h-12 rounded-lg bg-purple-500/20 flex items-center justify-center mb-4 group-hover:shadow-lg group-hover:shadow-purple-500/30 transition-shadow">
              <Store className="w-6 h-6 text-purple-400" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Free Store Pickup</h3>
            <p className="text-muted-foreground mb-4">
              Order online and pick up at our Dallas location. Available 24/7 with locker access.
            </p>
            <Badge variant="outline" className="border-purple-500/30 text-purple-400">
              Ready in 1 Hour
            </Badge>
          </div>

          {/* Local Delivery */}
          <div className="p-6 rounded-xl bg-card/50 border border-border/50 hover:border-pink-500/50 transition-colors group">
            <div className="w-12 h-12 rounded-lg bg-pink-500/20 flex items-center justify-center mb-4 group-hover:shadow-lg group-hover:shadow-pink-500/30 transition-shadow">
              <MapPin className="w-6 h-6 text-pink-400" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Same-Day Delivery</h3>
            <p className="text-muted-foreground mb-4">
              On-demand delivery in Dallas via Uber, Lyft, and DoorDash. Live tracking included.
            </p>
            <Badge variant="outline" className="border-pink-500/30 text-pink-400">
              Under 2 Hours
            </Badge>
          </div>
        </div>
      </div>
    </section>
  );
}
