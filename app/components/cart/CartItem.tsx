import { Trash2, Save } from 'lucide-react';
import { Button } from '~/components/ui/button';
import { QuantitySelector } from '~/components/product/QuantitySelector';
import { StockStatus } from '~/components/product/StockStatus';
import { useCart, type CartItem as CartItemType } from '~/utils/cart';
import { useState } from 'react';
import { RemoveItemDialog } from './RemoveItemDialog';

interface CartItemProps {
  item: CartItemType;
  readOnly?: boolean;
}

export function CartItem({ item, readOnly = false }: CartItemProps) {
  const cart = useCart();
  const [showRemoveDialog, setShowRemoveDialog] = useState(false);

  const basePrice = item.product?.isOnSale && item.product?.salePrice
    ? parseFloat(item.product.salePrice)
    : parseFloat(item.product?.price || '0');
  const variantModifier = item.variant
    ? parseFloat(item.variant.priceModifier || '0')
    : 0;
  const itemPrice = basePrice + variantModifier;
  const totalPrice = (itemPrice * item.quantity).toFixed(2);
  const originalPrice = item.product?.isOnSale ? parseFloat(item.product.price) : null;

  const stockInventory = item.variant?.inventory || item.product?.inventory || 0;
  const isOutOfStock = stockInventory === 0;

  const handleQuantityChange = async (newQuantity: number) => {
    if (newQuantity === 0) {
      setShowRemoveDialog(true);
    } else {
      await cart.updateQuantity(item.id, newQuantity);
    }
  };

  const handleRemoveClick = () => {
    setShowRemoveDialog(true);
  };

  const handleSaveForLater = async () => {
    await cart.saveForLater(item.id);
  };

  return (
    <>
      <div className="flex gap-4 py-4 border-b border-slate-700/50">
        {/* Product Image */}
        <div className="flex-shrink-0">
          <img
            src={item.product?.thumbnailUrl || ''}
            alt={item.product?.name || 'Product'}
            className="w-24 h-24 object-cover rounded-lg bg-slate-800"
          />
        </div>

        {/* Product Info */}
        <div className="flex-1">
          <h3 className="font-semibold text-lg mb-1">{item.product?.name}</h3>

          {/* Variant Info */}
          {item.variant && (
            <div className="text-sm text-slate-400 mb-2">
              {item.variant.size && <span>Size: {item.variant.size} • </span>}
              {item.variant.flavor && <span>Flavor: {item.variant.flavor} • </span>}
              {item.variant.nicotineStrength && (
                <span>Strength: {item.variant.nicotineStrength}</span>
              )}
            </div>
          )}

          {/* Stock Status */}
          <div className="mb-3">
            <StockStatus inventory={stockInventory} />
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-semibold text-cyan-400">
              ${itemPrice.toFixed(2)}
            </span>
            {originalPrice && originalPrice !== itemPrice && (
              <span className="text-sm text-slate-400 line-through">
                ${originalPrice.toFixed(2)}
              </span>
            )}
          </div>
        </div>

        {/* Actions Column */}
        <div className="flex flex-col items-end justify-between">
          {/* Quantity Display/Selector */}
          {readOnly ? (
            <div className="text-right">
              <div className="text-sm text-slate-400">Qty</div>
              <div className="text-lg font-semibold">{item.quantity}</div>
            </div>
          ) : (
            <QuantitySelector
              quantity={item.quantity}
              onQuantityChange={handleQuantityChange}
              max={stockInventory}
              disabled={isOutOfStock}
            />
          )}

          {/* Total Price */}
          <div className="text-right mb-3">
            <div className="text-sm text-slate-400">Total</div>
            <div className="text-lg font-semibold text-cyan-400">${totalPrice}</div>
          </div>

          {/* Action Buttons */}
          {!readOnly && (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="border-slate-600 hover:bg-slate-800/50"
                onClick={handleSaveForLater}
                title="Save for later"
              >
                <Save className="w-4 h-4" />
              </Button>

              <Button
                variant="outline"
                size="sm"
                className="border-red-600/50 hover:bg-red-600/10 text-red-400 hover:text-red-300"
                onClick={handleRemoveClick}
                title="Remove item"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Remove Confirmation Dialog */}
      <RemoveItemDialog
        isOpen={showRemoveDialog}
        onClose={() => setShowRemoveDialog(false)}
        onConfirm={() => {
          setShowRemoveDialog(false);
          cart.removeItem(item.id);
        }}
        productName={item.product?.name || 'Product'}
      />
    </>
  );
}
