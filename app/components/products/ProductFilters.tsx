import { useState, useEffect } from 'react';
import { Checkbox } from '~/components/ui/checkbox';
import { Label } from '~/components/ui/label';
import { Button } from '~/components/ui/button';
import { Slider } from '~/components/ui/slider';
import { Badge } from '~/components/ui/badge';

interface FilterOptions {
  brands: string[];
  minPrice: number;
  maxPrice: number;
}

interface ProductFiltersProps {
  onFiltersChange: (filters: FilterState) => void;
  filterOptions: FilterOptions;
  categories: { id: string; name: string; slug: string }[];
  initialFilters?: FilterState;
}

export interface FilterState {
  category?: string;
  priceMin?: number;
  priceMax?: number;
  brand?: string;
  inStock?: boolean;
}

export function ProductFilters({
  onFiltersChange,
  filterOptions,
  categories,
  initialFilters = {}
}: ProductFiltersProps) {
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [priceRange, setPriceRange] = useState<[number, number]>([
    initialFilters.priceMin ?? filterOptions.minPrice,
    initialFilters.priceMax ?? filterOptions.maxPrice
  ]);

  useEffect(() => {
    onFiltersChange(filters);
  }, [filters, onFiltersChange]);

  useEffect(() => {
    setFilters(prev => ({
      ...prev,
      priceMin: priceRange[0],
      priceMax: priceRange[1]
    }));
  }, [priceRange]);

  const handleCategoryChange = (slug: string) => {
    setFilters(prev => ({
      ...prev,
      category: prev.category === slug ? undefined : slug
    }));
  };

  const handleBrandChange = (brand: string) => {
    setFilters(prev => ({
      ...prev,
      brand: prev.brand === brand ? undefined : brand
    }));
  };

  const handleInStockChange = (checked: boolean) => {
    setFilters(prev => ({
      ...prev,
      inStock: checked || undefined
    }));
  };

  const handleClearAll = () => {
    setFilters({});
    setPriceRange([filterOptions.minPrice, filterOptions.maxPrice]);
  };

  const activeFilterCount = Object.values(filters).filter(v => v !== undefined).length;

  return (
    <div className="space-y-6">
      {/* Clear All Button */}
      {activeFilterCount > 0 && (
        <Button
          variant="outline"
          size="sm"
          onClick={handleClearAll}
          className="w-full"
        >
          Clear All Filters <Badge className="ml-2">{activeFilterCount}</Badge>
        </Button>
      )}

      {/* Categories */}
      <div className="space-y-3">
        <h3 className="font-semibold text-sm">Categories</h3>
        <div className="space-y-2">
          {categories.map(category => (
            <div key={category.id} className="flex items-center space-x-2">
              <Checkbox
                id={`category-${category.slug}`}
                checked={filters.category === category.slug}
                onCheckedChange={() => handleCategoryChange(category.slug)}
              />
              <Label htmlFor={`category-${category.slug}`} className="cursor-pointer text-sm">
                {category.name}
              </Label>
            </div>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="space-y-3">
        <h3 className="font-semibold text-sm">Price Range</h3>
        <Slider
          min={filterOptions.minPrice}
          max={filterOptions.maxPrice}
          step={1}
          value={priceRange}
          onValueChange={(value) => setPriceRange(value as [number, number])}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-slate-400">
          <span>${priceRange[0].toFixed(2)}</span>
          <span>${priceRange[1].toFixed(2)}</span>
        </div>
      </div>

      {/* Brands */}
      {filterOptions.brands.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-semibold text-sm">Brands</h3>
          <div className="space-y-2">
            {filterOptions.brands.map(brand => (
              <div key={brand} className="flex items-center space-x-2">
                <Checkbox
                  id={`brand-${brand}`}
                  checked={filters.brand === brand}
                  onCheckedChange={() => handleBrandChange(brand)}
                />
                <Label htmlFor={`brand-${brand}`} className="cursor-pointer text-sm">
                  {brand}
                </Label>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Availability */}
      <div className="space-y-3">
        <h3 className="font-semibold text-sm">Availability</h3>
        <div className="flex items-center space-x-2">
          <Checkbox
            id="in-stock"
            checked={filters.inStock || false}
            onCheckedChange={handleInStockChange}
          />
          <Label htmlFor="in-stock" className="cursor-pointer text-sm">
            In Stock Only
          </Label>
        </div>
      </div>
    </div>
  );
}
