import { Card } from '~/components/ui/card';
import { Link } from 'react-router';
import { AlertTriangle } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  inventory: number;
  price: number;
  thumbnailUrl: string;
  critical: boolean;
}

interface LowStockAlertsProps {
  products: Product[];
}

export function LowStockAlerts({ products }: LowStockAlertsProps) {
  return (
    <Card className="bg-slate-800/50 border-slate-700/50 p-6">
      <h3 className="text-lg font-semibold text-white mb-6">Low Stock Alerts</h3>
      <div className="space-y-3 max-h-[400px] overflow-y-auto">
        {products.length === 0 ? (
          <p className="text-center text-slate-400 py-8">No low stock products</p>
        ) : (
          products.map((product) => (
            <Link key={product.id} to={`/admin/products/${product.id}`}>
              <div className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-700/30 transition-colors cursor-pointer border border-slate-700/30">
                <div className="flex-shrink-0">
                  <img
                    src={product.thumbnailUrl}
                    alt={product.name}
                    className="w-12 h-12 rounded object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {product.name}
                  </p>
                  <p className="text-xs text-slate-400">
                    ${product.price.toFixed(2)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <p className={`text-sm font-bold ${product.critical ? 'text-red-500' : 'text-amber-500'}`}>
                      {product.inventory}
                    </p>
                    {product.critical && (
                      <AlertTriangle className="w-4 h-4 text-red-500" />
                    )}
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    product.critical
                      ? 'bg-red-500/20 text-red-400'
                      : 'bg-amber-500/20 text-amber-400'
                  }`}>
                    {product.critical ? 'Critical' : 'Low'}
                  </span>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </Card>
  );
}
