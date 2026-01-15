import { redirect } from 'react-router';
import { callTrpc } from '~/utils/trpc.server';
import type { Route } from './+types/wishlist';
import { useWishlist } from '~/utils/wishlist';
import { WishlistItem } from '~/components/wishlist/WishlistItem';
import { EmptyWishlist } from '~/components/wishlist/EmptyWishlist';
import { WishlistRecommendations } from '~/components/wishlist/WishlistRecommendations';
import { ShareWishlistDialog } from '~/components/wishlist/ShareWishlistDialog';
import { Heart, ChevronLeft } from 'lucide-react';
import { Button } from '~/components/ui/button';
import { Link } from 'react-router';

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { isSignedIn, user } = await caller.auth.me();

  if (!isSignedIn) {
    return redirect('/login');
  }

  return { user };
}

export default function WishlistPage({ }: Route.ComponentProps) {
  const wishlist = useWishlist();

  const hasItems = wishlist.items && wishlist.items.length > 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link to="/dashboard">
                <Button variant="ghost" size="sm">
                  <ChevronLeft className="w-4 h-4" />
                </Button>
              </Link>
              <div className="flex items-center gap-2">
                <Heart className="h-6 w-6 text-pink-400" />
                <h1 className="text-xl font-bold">Wishlist</h1>
              </div>
            </div>
            {hasItems && (
              <ShareWishlistDialog itemCount={wishlist.items.length} />
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12">
        {!hasItems ? (
          <EmptyWishlist />
        ) : (
          <div className="space-y-8">
            {/* Wishlist Items */}
            <div>
              <h2 className="text-lg font-semibold mb-4">
                Saved Items ({wishlist.items.length})
              </h2>
              <div className="grid gap-4">
                {wishlist.items.map((item) => (
                  <WishlistItem key={item.productId} item={item} />
                ))}
              </div>
            </div>

            {/* Recommendations */}
            {wishlist.recommendations.length > 0 && (
              <WishlistRecommendations />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
