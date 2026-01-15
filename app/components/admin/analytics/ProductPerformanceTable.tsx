import { ChevronRight, ChevronLeft, TrendingUp, Eye, ShoppingCart } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '~/components/ui/card';
import { Button } from '~/components/ui/button';

interface Product {
  id: string;
  name: string;
  views: number;
  sales: number;
  revenue: number;
  conversionRate: number;
  price: number;
  inventory: number;
  thumbnailUrl?: string;
}

interface ProductPerformanceTableProps {
  products: Product[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onSortChange?: (sortBy: string, order: string) => void;
  isLoading?: boolean;
}

export function ProductPerformanceTable({
  products,
  total,
  page,
  limit,
  totalPages,
  onPageChange,
  onSortChange,
  isLoading = false,
}: ProductPerformanceTableProps) {
  if (isLoading) {
    return (
      <Card className="bg-slate-800/50 border-slate-700/50">
        <CardContent className="pt-8">
          <div className="text-center text-slate-400">Loading product performance data...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-slate-800/50 border-slate-700/50">
      <CardHeader>
        <CardTitle className="text-white">Product Performance</CardTitle>
        <CardDescription className="text-slate-400">
          Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total.toLocaleString()} products
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {products.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700 text-slate-300">
                      <th className="px-4 py-3 text-left font-medium">Product</th>
                      <th className="px-4 py-3 text-right font-medium">Views</th>
                      <th className="px-4 py-3 text-right font-medium">Sales</th>
                      <th className="px-4 py-3 text-right font-medium">Revenue</th>
                      <th className="px-4 py-3 text-right font-medium">Conversion</th>
                      <th className="px-4 py-3 text-right font-medium">Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product) => (
                      <tr
                        key={product.id}
                        className="border-b border-slate-700/50 hover:bg-slate-700/20 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {product.thumbnailUrl && (
                              <img
                                src={product.thumbnailUrl}
                                alt={product.name}
                                className="w-10 h-10 rounded object-cover"
                              />
                            )}
                            <div>
                              <div className="font-medium text-slate-200">{product.name}</div>
                              <div className="text-xs text-slate-500">${product.price.toFixed(2)}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2 text-slate-300">
                            <Eye className="w-4 h-4 text-blue-400" />
                            {product.views.toLocaleString()}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2 text-slate-300">
                            <ShoppingCart className="w-4 h-4 text-cyan-400" />
                            {product.sales.toLocaleString()}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className="font-medium text-slate-200">${product.revenue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <TrendingUp className="w-4 h-4 text-emerald-400" />
                            <span
                              className={`font-medium ${
                                product.conversionRate > 5
                                  ? 'text-emerald-400'
                                  : product.conversionRate > 2
                                    ? 'text-yellow-400'
                                    : 'text-red-400'
                              }`}
                            >
                              {product.conversionRate.toFixed(2)}%
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                              product.inventory > 20
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : product.inventory > 5
                                  ? 'bg-yellow-500/20 text-yellow-300'
                                  : 'bg-red-500/20 text-red-300'
                            }`}
                          >
                            {product.inventory}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between pt-4">
                <div className="text-sm text-slate-400">
                  Page {page} of {totalPages}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => onPageChange(page - 1)}
                    className="border-slate-600 text-slate-300 hover:bg-slate-700/50 disabled:opacity-50"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => onPageChange(page + 1)}
                    className="border-slate-600 text-slate-300 hover:bg-slate-700/50 disabled:opacity-50"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-slate-400">No products found</div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
