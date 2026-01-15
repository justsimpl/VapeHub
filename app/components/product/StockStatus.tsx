import { Badge } from '~/components/ui/badge';
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';

interface StockStatusProps {
  inventory: number;
  showQuantity?: boolean;
}

export function StockStatus({ inventory, showQuantity = true }: StockStatusProps) {
  if (inventory === 0) {
    return (
      <div className="flex items-center gap-2">
        <Badge variant="destructive" className="gap-1">
          <AlertCircle className="h-3 w-3" />
          Out of Stock
        </Badge>
      </div>
    );
  }

  if (inventory < 10) {
    return (
      <div className="flex flex-col gap-2">
        <Badge variant="secondary" className="gap-1 w-fit bg-amber-900/20 text-amber-200 border-amber-700/30">
          <Clock className="h-3 w-3" />
          Low Stock
        </Badge>
        {showQuantity && (
          <p className="text-sm text-slate-400">
            Only <span className="text-amber-400 font-semibold">{inventory}</span> left in stock
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Badge variant="secondary" className="gap-1 bg-emerald-900/20 text-emerald-200 border-emerald-700/30">
        <CheckCircle2 className="h-3 w-3" />
        In Stock
      </Badge>
    </div>
  );
}
