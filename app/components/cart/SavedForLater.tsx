import { useCart, type SavedItem } from '~/utils/cart';
import { Button } from '~/components/ui/button';
import { ShoppingCart, Trash2 } from 'lucide-react';
import { StockStatus } from '~/components/product/StockStatus';

interface SavedItemCardProps {
  item: SavedItem;
}

function SavedItemCard({ item }: SavedItemCardProps) {
  const cart = useCart();

  const stockInventory = item.variant?.inventory || item.product?.inventory || 0;
  const isOutOfStock = stockInventory === 0;

  const handleMoveToCart = async () => {
    await cart.moveToCart(item.id, 1);
  };

  const handleRemove = async () => {
    // For saved items, we just remove them from the saved list
    // This is a simplified version - a full implementation might have a separate endpoint
    // For now, we'll just show this as a placeholder
  };

  return (
    <div className="flex gap-4 py-4 border-b border-slate-700/50 last:border-b-0">
      {/* Product Image */}
      <div className="flex-shrink-0">
        <img
          src={item.product?.thumbnailUrl || ''}
          alt={item.product?.name || 'Product'}
          className="w-20 h-20 object-cover rounded-lg bg-slate-800"
        />
      </div>

      {/* Product Info */}
      <div className="flex-1">
        <h4 className="font-semibold">{item.product?.name}</h4>

        {/* Variant Info */}
        {item.variant && (
          <div className="text-xs text-slate-400 mt-1">
            {item.variant.size && <span>Size: {item.variant.size} • </span>}
            {item.variant.flavor && <span>Flavor: {item.variant.flavor}</span>}
          </div>
        )}

        {/* Price */}
        <div className="mt-2">
          <span className="text-cyan-400 font-semibold">
            ${(parseFloat(item.product?.price || '0')).toFixed(2)}
          </span>
        </div>

        {/* Stock Status */}
        <div className="mt-2">
          <StockStatus inventory={stockInventory} />
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col items-end justify-center gap-2">
        <Button
          size="sm"
          className="bg-cyan-600 hover:bg-cyan-500 text-white w-32"
          onClick={handleMoveToCart}
          disabled={isOutOfStock}
        >
          <ShoppingCart className="w-4 h-4 mr-2" />
          {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
        </Button>

        <Button
          size="sm"
          variant="outline"
          className="border-slate-600 hover:bg-slate-800/50 w-32"
          onClick={handleRemove}
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

export function SavedForLater() {
  const cart = useCart();

  if (!cart.savedItems || cart.savedItems.length === 0) {
    return null;
  }

  return (
    <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6 mb-8">
      <h2 className="text-xl font-semibold mb-4">Saved for Later ({cart.savedItems.length})</h2>

      <div className="space-y-2">
        {cart.savedItems.map((item) => (
          <SavedItemCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}
