import { Heart, Lock } from 'lucide-react';
import type { Route } from './+types/wishlist.shared.$token';
import { Card, CardContent } from '~/components/ui/card';

export async function loader({ params }: Route.LoaderArgs) {
  // In a real implementation, this would:
  // 1. Look up the share token in the wishlistShares table
  // 2. Verify it hasn't expired
  // 3. Fetch the associated user's wishlist
  // 4. Return the wishlist items and owner info

  const { token } = params;

  // For now, return a placeholder
  return {
    token,
    owner: null as { email: string } | null,
    items: [] as any[],
    expiresAt: null as Date | null,
  };
}

export default function SharedWishlistPage({
  loaderData,
}: Route.ComponentProps) {
  const { owner, items, expiresAt } = loaderData;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <Heart className="h-6 w-6 text-pink-400" />
              <h1 className="text-xl font-bold">Shared Wishlist</h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12">
        {!owner ? (
          <Card className="bg-card/50 border-border/50 max-w-md mx-auto">
            <CardContent className="p-8 text-center">
              <Lock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2">
                Wishlist Not Found
              </h2>
              <p className="text-muted-foreground mb-4">
                This wishlist link may have expired or is no longer available.
              </p>
            </CardContent>
          </Card>
        ) : items.length === 0 ? (
          <Card className="bg-card/50 border-border/50 max-w-md mx-auto">
            <CardContent className="p-8 text-center">
              <Heart className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2">Wishlist is Empty</h2>
              <p className="text-muted-foreground">
                {owner?.email} hasn't saved any items yet.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div>
            <div className="mb-8">
              <h2 className="text-2xl font-bold">
                {owner?.email}'s Wishlist
              </h2>
              {expiresAt && (
                <p className="text-sm text-muted-foreground mt-1">
                  Share link expires on{' '}
                  {new Date(expiresAt).toLocaleDateString()}
                </p>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {/* Wishlist items would be rendered here */}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
