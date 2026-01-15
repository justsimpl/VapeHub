import { Badge } from '~/components/ui/badge';
import { Button } from '~/components/ui/button';
import { X } from 'lucide-react';
import type { FilterState } from './ProductFilters';

interface ActiveFiltersProps {
  filters: FilterState;
  onRemoveFilter: (filterKey: keyof FilterState) => void;
  productCount: number;
  categories?: { id: string; name: string; slug: string }[];
}

export function ActiveFilters({
  filters,
  onRemoveFilter,
  productCount,
  categories = []
}: ActiveFiltersProps) {
  const getCategoryName = (slug: string) => {
    return categories.find(c => c.slug === slug)?.name || slug;
  };

  const filterLabels: Record<string, string> = {
    category: filters.category ? `Category: ${getCategoryName(filters.category)}` : '',
    priceMin: filters.priceMin !== undefined ? `Min: $${filters.priceMin.toFixed(2)}` : '',
    priceMax: filters.priceMax !== undefined ? `Max: $${filters.priceMax.toFixed(2)}` : '',
    brand: filters.brand ? `Brand: ${filters.brand}` : '',
    inStock: filters.inStock ? 'In Stock Only' : ''
  };

  const activeFilters = Object.entries(filterLabels)
    .filter(([_, label]) => label)
    .map(([key, label]) => ({ key: key as keyof FilterState, label }));

  if (activeFilters.length === 0) {
    return null;
  }

  return (
    <div className="mb-6 space-y-3">
      <div className="flex flex-wrap gap-2">
        {activeFilters.map(({ key, label }) => (
          <Badge key={key} variant="secondary" className="flex items-center gap-2 px-3 py-1.5">
            {label}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onRemoveFilter(key)}
              className="ml-1 p-0 h-4 w-4 hover:bg-transparent"
            >
              <X className="w-3 h-3" />
            </Button>
          </Badge>
        ))}
      </div>
      <p className="text-sm text-slate-400">
        Showing <span className="font-semibold text-cyan-400">{productCount}</span> product{productCount !== 1 ? 's' : ''}
      </p>
    </div>
  );
}
