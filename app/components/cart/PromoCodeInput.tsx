import { useState } from 'react';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { useCart } from '~/utils/cart';
import { X, Percent } from 'lucide-react';
import { Badge } from '~/components/ui/badge';

export function PromoCodeInput() {
  const cart = useCart();
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const appliedCode = cart.totals?.discountCode;

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;

    setIsLoading(true);
    try {
      await cart.applyPromoCode(code);
      setCode('');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemove = async () => {
    setIsLoading(true);
    try {
      await cart.removePromoCode();
    } finally {
      setIsLoading(false);
    }
  };

  if (appliedCode) {
    return (
      <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Percent className="w-5 h-5 text-emerald-400" />
            <div>
              <div className="text-sm font-semibold text-emerald-400">Discount Applied</div>
              <Badge variant="outline" className="border-emerald-500/50 text-emerald-400 mt-1">
                {appliedCode}
              </Badge>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRemove}
            disabled={isLoading}
            className="text-emerald-400 hover:text-emerald-300"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleApply} className="space-y-3">
      <div>
        <label className="text-sm font-medium text-slate-300 mb-2 block">
          Have a promo code?
        </label>
        <div className="flex gap-2">
          <Input
            placeholder="Enter promo code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            disabled={isLoading}
            className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
          />
          <Button
            type="submit"
            disabled={isLoading || !code.trim()}
            className="bg-slate-700 hover:bg-slate-600 text-white whitespace-nowrap"
          >
            Apply
          </Button>
        </div>
      </div>
      <p className="text-xs text-slate-500">
        Try: SAVE10, FLAT5, or WELCOME
      </p>
    </form>
  );
}
