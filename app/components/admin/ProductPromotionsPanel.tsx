import { Card } from '~/components/ui/card';
import { Input } from '~/components/ui/input';
import { Switch } from '~/components/ui/switch';
import { Star, Zap, Sparkles } from 'lucide-react';

interface ProductPromotionsPanelProps {
  isFeatured: boolean;
  isOnSale: boolean;
  salePrice: number | null;
  isNewArrival: boolean;
  onFeatureChange: (value: boolean) => void;
  onSaleChange: (value: boolean) => void;
  onSalePriceChange: (value: number | null) => void;
  onNewArrivalChange: (value: boolean) => void;
}

export function ProductPromotionsPanel({
  isFeatured,
  isOnSale,
  salePrice,
  isNewArrival,
  onFeatureChange,
  onSaleChange,
  onSalePriceChange,
  onNewArrivalChange,
}: ProductPromotionsPanelProps) {
  return (
    <div className="space-y-4">
      {/* Featured */}
      <Card className="bg-slate-800/50 border-slate-700/50 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Star className="w-5 h-5 text-purple-400" />
            <div>
              <p className="font-medium text-white">Featured Product</p>
              <p className="text-xs text-slate-400">Display on homepage featured section</p>
            </div>
          </div>
          <Switch checked={isFeatured} onCheckedChange={onFeatureChange} />
        </div>
      </Card>

      {/* On Sale */}
      <Card className="bg-slate-800/50 border-slate-700/50 p-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Zap className="w-5 h-5 text-red-400" />
              <div>
                <p className="font-medium text-white">On Sale</p>
                <p className="text-xs text-slate-400">Apply a sale price to this product</p>
              </div>
            </div>
            <Switch checked={isOnSale} onCheckedChange={onSaleChange} />
          </div>

          {isOnSale && (
            <div className="pl-8">
              <label className="text-xs font-medium text-slate-300 block mb-2">Sale Price</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-500"
                value={salePrice || ''}
                onChange={(e) =>
                  onSalePriceChange(e.target.value ? parseFloat(e.target.value) : null)
                }
              />
            </div>
          )}
        </div>
      </Card>

      {/* New Arrival */}
      <Card className="bg-slate-800/50 border-slate-700/50 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-cyan-400" />
            <div>
              <p className="font-medium text-white">New Arrival</p>
              <p className="text-xs text-slate-400">Mark as recently added product</p>
            </div>
          </div>
          <Switch checked={isNewArrival} onCheckedChange={onNewArrivalChange} />
        </div>
      </Card>

      {/* Summary */}
      <div className="bg-slate-700/20 border border-slate-600 rounded-lg p-3">
        <p className="text-sm text-slate-300">
          {[
            isFeatured && 'Featured',
            isOnSale && 'On Sale',
            isNewArrival && 'New Arrival',
          ]
            .filter(Boolean)
            .join(', ') || 'No promotions active'}
        </p>
      </div>
    </div>
  );
}
