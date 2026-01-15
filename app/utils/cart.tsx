import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { trpc } from './trpc';
import { toast } from 'sonner';

export interface CartItem {
  id: string;
  userId: string;
  productId: string;
  variantId: string | null;
  quantity: number;
  product?: {
    id: string;
    name: string;
    price: string;
    salePrice: string | null;
    thumbnailUrl: string;
    inventory: number;
    isOnSale: boolean;
  };
  variant?: {
    id: string;
    sku: string;
    size?: string;
    flavor?: string;
    nicotineStrength?: string;
    priceModifier: string;
    inventory: number;
  };
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface SavedItem {
  id: string;
  userId: string;
  productId: string;
  variantId: string | null;
  product?: {
    id: string;
    name: string;
    price: string;
    salePrice: string | null;
    thumbnailUrl: string;
    inventory: number;
  };
  variant?: {
    id: string;
    sku: string;
    size?: string;
    flavor?: string;
    nicotineStrength?: string;
    priceModifier: string;
    inventory: number;
  };
  createdAt: string | Date;
}

export interface Totals {
  subtotal: number;
  discount: number;
  discountCode: string | null;
  tax: number;
  total: number;
  itemCount: number;
}

interface CartContextType {
  items: CartItem[];
  savedItems: SavedItem[];
  totals: Totals | null;
  isLoading: boolean;
  addToCart: (productId: string, variantId?: string, quantity?: number) => Promise<void>;
  updateQuantity: (cartItemId: string, quantity: number) => Promise<void>;
  removeItem: (cartItemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  saveForLater: (cartItemId: string) => Promise<void>;
  moveToCart: (savedItemId: string, quantity?: number) => Promise<void>;
  applyPromoCode: (code: string) => Promise<void>;
  removePromoCode: () => Promise<void>;
  refetch: () => Promise<void>;
}

const CartContext = createContext<CartContextType | null>(null);

function CartProviderInner({ children }: { children: ReactNode }) {
  const [isClient, setIsClient] = useState(typeof window !== 'undefined');
  const utils = trpc.useUtils();

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Queries
  const cartQuery = trpc.cart.getCart.useQuery(undefined, {
    enabled: isClient,
    refetchOnWindowFocus: false,
  });

  const savedQuery = trpc.cart.getSavedItems.useQuery(undefined, {
    enabled: isClient,
    refetchOnWindowFocus: false,
  });

  const totalsQuery = trpc.cart.calculateTotals.useQuery(undefined, {
    enabled: isClient && (cartQuery.data?.items?.length ?? 0) > 0,
    refetchOnWindowFocus: false,
  });

  // Mutations
  const addToCartMutation = trpc.cart.addToCart.useMutation({
    onSuccess: async () => {
      await utils.cart.getCart.invalidate();
      await utils.cart.calculateTotals.invalidate();
      toast.success('Added to cart');
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const updateQuantityMutation = trpc.cart.updateQuantity.useMutation({
    onSuccess: async () => {
      await utils.cart.getCart.invalidate();
      await utils.cart.calculateTotals.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const removeItemMutation = trpc.cart.removeItem.useMutation({
    onSuccess: async () => {
      await utils.cart.getCart.invalidate();
      await utils.cart.calculateTotals.invalidate();
      toast.success('Item removed from cart');
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const clearCartMutation = trpc.cart.clearCart.useMutation({
    onSuccess: async () => {
      await utils.cart.getCart.invalidate();
      await utils.cart.calculateTotals.invalidate();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const saveForLaterMutation = trpc.cart.saveForLater.useMutation({
    onSuccess: async () => {
      await utils.cart.getCart.invalidate();
      await utils.cart.getSavedItems.invalidate();
      await utils.cart.calculateTotals.invalidate();
      toast.success('Item saved for later');
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const moveToCartMutation = trpc.cart.moveToCart.useMutation({
    onSuccess: async () => {
      await utils.cart.getSavedItems.invalidate();
      await utils.cart.getCart.invalidate();
      await utils.cart.calculateTotals.invalidate();
      toast.success('Item moved to cart');
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const applyPromoMutation = trpc.cart.applyPromoCode.useMutation({
    onSuccess: async () => {
      await utils.cart.getCart.invalidate();
      await utils.cart.calculateTotals.invalidate();
      toast.success('Promo code applied');
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const removePromoMutation = trpc.cart.removePromoCode.useMutation({
    onSuccess: async () => {
      await utils.cart.getCart.invalidate();
      await utils.cart.calculateTotals.invalidate();
      toast.success('Promo code removed');
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Action functions
  const addToCart = useCallback(
    async (productId: string, variantId?: string, quantity?: number) => {
      await addToCartMutation.mutateAsync({
        productId,
        variantId,
        quantity: quantity || 1,
      });
    },
    [addToCartMutation]
  );

  const updateQuantity = useCallback(
    async (cartItemId: string, quantity: number) => {
      await updateQuantityMutation.mutateAsync({ cartItemId, quantity });
    },
    [updateQuantityMutation]
  );

  const removeItem = useCallback(
    async (cartItemId: string) => {
      await removeItemMutation.mutateAsync({ cartItemId });
    },
    [removeItemMutation]
  );

  const clearCart = useCallback(
    async () => {
      await clearCartMutation.mutateAsync();
    },
    [clearCartMutation]
  );

  const saveForLater = useCallback(
    async (cartItemId: string) => {
      await saveForLaterMutation.mutateAsync({ cartItemId });
    },
    [saveForLaterMutation]
  );

  const moveToCart = useCallback(
    async (savedItemId: string, quantity?: number) => {
      await moveToCartMutation.mutateAsync({ savedForLaterId: savedItemId, quantity });
    },
    [moveToCartMutation]
  );

  const applyPromoCode = useCallback(
    async (code: string) => {
      await applyPromoMutation.mutateAsync({ code });
    },
    [applyPromoMutation]
  );

  const removePromoCode = useCallback(
    async () => {
      await removePromoMutation.mutateAsync();
    },
    [removePromoMutation]
  );

  const refetch = useCallback(async () => {
    await Promise.all([
      cartQuery.refetch(),
      savedQuery.refetch(),
      totalsQuery.refetch(),
    ]);
  }, [cartQuery, savedQuery, totalsQuery]);

  const value: CartContextType = {
    items: (cartQuery.data?.items as CartItem[]) || [],
    savedItems: (savedQuery.data?.items as SavedItem[]) || [],
    totals: (totalsQuery.data as Totals) || null,
    isLoading:
      isClient &&
      (cartQuery.isLoading || savedQuery.isLoading || totalsQuery.isLoading),
    addToCart,
    updateQuantity,
    removeItem,
    clearCart,
    saveForLater,
    moveToCart,
    applyPromoCode,
    removePromoCode,
    refetch,
  };

  return (
    <CartContext.Provider value={value}>{children}</CartContext.Provider>
  );
}

interface CartProviderProps {
  children: ReactNode;
}

export function CartProvider({ children }: CartProviderProps) {
  return <CartProviderInner>{children}</CartProviderInner>;
}

export function useCart(): CartContextType {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
