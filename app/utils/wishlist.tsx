import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { trpc } from './trpc';
import { toast } from 'sonner';

export interface WishlistItem {
  userId: string;
  productId: string;
  createdAt: string | Date;
  product?: {
    id: string;
    name: string;
    price: string;
    salePrice: string | null;
    thumbnailUrl: string;
    inventory: number;
    isOnSale: boolean;
  };
}

export interface RecommendationItem {
  id: string;
  name: string;
  price: string;
  salePrice: string | null;
  thumbnailUrl: string;
  inventory: number;
  isOnSale: boolean;
  category?: string;
}

interface WishlistContextType {
  items: WishlistItem[];
  recommendations: RecommendationItem[];
  isLoading: boolean;
  addToWishlist: (productId: string) => Promise<void>;
  removeFromWishlist: (productId: string) => Promise<void>;
  isInWishlist: (productId: string) => Promise<boolean>;
  moveToCart: (productId: string, quantity?: number) => Promise<void>;
  getRecommendations: () => Promise<void>;
  generateShareLink: (expirationDays?: number) => Promise<{ shareUrl: string; expiresAt: Date }>;
  refetch: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextType | null>(null);

function WishlistProviderInner({ children }: { children: ReactNode }) {
  const [isClient, setIsClient] = useState(typeof window !== 'undefined');
  const utils = trpc.useUtils();

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Queries
  const wishlistQuery = trpc.wishlist.getWishlist.useQuery(undefined, {
    enabled: isClient,
    refetchOnWindowFocus: false,
  });

  const recommendationsQuery = trpc.wishlist.getRecommendations.useQuery(
    undefined,
    {
      enabled: isClient && (wishlistQuery.data?.items?.length ?? 0) > 0,
      refetchOnWindowFocus: false,
    }
  );

  // Mutations
  const addToWishlistMutation = trpc.wishlist.addToWishlist.useMutation({
    onSuccess: async () => {
      await utils.wishlist.getWishlist.invalidate();
      toast.success('Added to wishlist');
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const removeFromWishlistMutation = trpc.wishlist.removeFromWishlist.useMutation({
    onSuccess: async () => {
      await utils.wishlist.getWishlist.invalidate();
      toast.success('Removed from wishlist');
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const isInWishlistQuery = trpc.wishlist.isInWishlist.useMutation();

  const moveToCartMutation = trpc.wishlist.moveToCart.useMutation({
    onSuccess: async () => {
      await utils.wishlist.getWishlist.invalidate();
      // Also invalidate cart if it's available
      try {
        await utils.cart.getCart.invalidate();
        await utils.cart.calculateTotals.invalidate();
      } catch (e) {
        // Cart utils might not exist yet
      }
      toast.success('Moved to cart');
    },
    onError: (error: any) => {
      toast.error(error.message);
    },
  });

  const generateShareLinkMutation = trpc.wishlist.generateShareLink.useMutation({
    onSuccess: (data) => {
      toast.success('Share link generated');
    },
    onError: (error: any) => {
      toast.error(error.message);
    },
  });

  // Action functions
  const addToWishlist = useCallback(
    async (productId: string) => {
      await addToWishlistMutation.mutateAsync({ productId });
    },
    [addToWishlistMutation]
  );

  const removeFromWishlist = useCallback(
    async (productId: string) => {
      await removeFromWishlistMutation.mutateAsync({ productId });
    },
    [removeFromWishlistMutation]
  );

  const isInWishlist = useCallback(
    async (productId: string): Promise<boolean> => {
      const result = await isInWishlistQuery.mutateAsync({ productId });
      return result.isInWishlist;
    },
    [isInWishlistQuery]
  );

  const moveToCart = useCallback(
    async (productId: string, quantity?: number) => {
      await moveToCartMutation.mutateAsync({ productId, quantity: quantity || 1 });
    },
    [moveToCartMutation]
  );

  const getRecommendations = useCallback(async () => {
    await recommendationsQuery.refetch();
  }, [recommendationsQuery]);

  const generateShareLink = useCallback(
    async (expirationDays?: number) => {
      const result = await generateShareLinkMutation.mutateAsync({
        expirationDays: expirationDays || 30,
      });
      return {
        shareUrl: result.shareUrl,
        expiresAt: new Date(result.expiresAt),
      };
    },
    [generateShareLinkMutation]
  );

  const refetch = useCallback(async () => {
    await Promise.all([wishlistQuery.refetch(), recommendationsQuery.refetch()]);
  }, [wishlistQuery, recommendationsQuery]);

  const value: WishlistContextType = {
    items: (wishlistQuery.data?.items as WishlistItem[]) || [],
    recommendations:
      (recommendationsQuery.data?.items as RecommendationItem[]) || [],
    isLoading:
      isClient &&
      (wishlistQuery.isLoading || recommendationsQuery.isLoading),
    addToWishlist,
    removeFromWishlist,
    isInWishlist,
    moveToCart,
    getRecommendations,
    generateShareLink,
    refetch,
  };

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

interface WishlistProviderProps {
  children: ReactNode;
}

export function WishlistProvider({ children }: WishlistProviderProps) {
  return <WishlistProviderInner>{children}</WishlistProviderInner>;
}

export function useWishlist(): WishlistContextType {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
}
