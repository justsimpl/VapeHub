import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Clock, ArrowRight } from 'lucide-react';
import type { Product } from '~/db/schema';

interface RecentViewsCardProps {
  views: Array<{
    id: string;
    product: Product;
    viewedAt: Date;
  }>;
}

function timeAgo(date: Date): string {
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);

  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return `${Math.floor(seconds / 604800)}w ago`;
}

export function RecentViewsCard({ views }: RecentViewsCardProps) {
  if (views.length === 0) {
    return (
      <Card className="bg-card/50 border-border/50">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="h-5 w-5 text-purple-400" />
              Recently Viewed
            </CardTitle>
            <CardDescription>Products you looked at</CardDescription>
          </div>
          <a href="/products" className="text-sm text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
            Browse <ArrowRight className="h-3 w-3" />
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
    );
  }

  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-5 w-5 text-purple-400" />
            Recently Viewed
          </CardTitle>
          <CardDescription>Products you looked at</CardDescription>
        </div>
        <a href="/products" className="text-sm text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
          Browse <ArrowRight className="h-3 w-3" />
        </a>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {views.map(({ product, viewedAt }) => (
            <a
              key={product.id}
              href={`/products/${product.id}`}
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors border border-border/30 hover:border-border/50 group"
            >
              <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                <img
                  src={product.thumbnailUrl}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {product.name}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {timeAgo(viewedAt)}
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-sm font-semibold text-foreground">
                  ${parseFloat(product.price.toString()).toFixed(2)}
                </p>
                {product.isOnSale && product.salePrice && (
                  <p className="text-xs text-red-400 line-through">
                    ${parseFloat(product.salePrice.toString()).toFixed(2)}
                  </p>
                )}
              </div>
            </a>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
