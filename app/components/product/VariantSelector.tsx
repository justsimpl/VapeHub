import type { ProductVariant } from '~/db/schema';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '~/components/ui/select';

interface VariantSelectorProps {
  variants: ProductVariant[];
  selectedVariant: ProductVariant | null;
  onVariantChange: (variant: ProductVariant) => void;
  priceBase: string;
}

// Group variants by option type
function groupVariants(variants: ProductVariant[]) {
  const groups: Record<string, ProductVariant[]> = {};

  for (const variant of variants) {
    if (variant.nicotineStrength) {
      if (!groups.nicotineStrength) groups.nicotineStrength = [];
      groups.nicotineStrength.push(variant);
    }
    if (variant.size) {
      if (!groups.size) groups.size = [];
      groups.size.push(variant);
    }
    if (variant.flavor) {
      if (!groups.flavor) groups.flavor = [];
      groups.flavor.push(variant);
    }
  }

  return groups;
}

export function VariantSelector({
  variants,
  selectedVariant,
  onVariantChange,
  priceBase
}: VariantSelectorProps) {
  if (variants.length === 0) {
    return null;
  }

  const groups = groupVariants(variants);

  // Get unique values for each variant type
  const nicotineStrengths = [...new Set(
    variants.filter(v => v.nicotineStrength).map(v => v.nicotineStrength)
  )];
  const sizes = [...new Set(
    variants.filter(v => v.size).map(v => v.size)
  )];
  const flavors = [...new Set(
    variants.filter(v => v.flavor).map(v => v.flavor)
  )];

  const handleNicotineChange = (strength: string) => {
    const variant = variants.find(v => v.nicotineStrength === strength);
    if (variant) {
      onVariantChange(variant);
    }
  };

  const handleSizeChange = (size: string) => {
    const variant = variants.find(v => v.size === size);
    if (variant) {
      onVariantChange(variant);
    }
  };

  const handleFlavorChange = (flavor: string) => {
    const variant = variants.find(v => v.flavor === flavor);
    if (variant) {
      onVariantChange(variant);
    }
  };

  return (
    <div className="space-y-6">
      {nicotineStrengths.length > 0 && (
        <div>
          <label className="text-sm font-semibold mb-2 block">Nicotine Strength</label>
          <Select
            value={selectedVariant?.nicotineStrength || ''}
            onValueChange={handleNicotineChange}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select nicotine strength" />
            </SelectTrigger>
            <SelectContent>
              {nicotineStrengths.map((strength) => (
                <SelectItem key={strength} value={strength || ''}>
                  {strength}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {sizes.length > 0 && (
        <div>
          <label className="text-sm font-semibold mb-2 block">Size</label>
          <Select
            value={selectedVariant?.size || ''}
            onValueChange={handleSizeChange}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select size" />
            </SelectTrigger>
            <SelectContent>
              {sizes.map((size) => (
                <SelectItem key={size} value={size || ''}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {flavors.length > 0 && (
        <div>
          <label className="text-sm font-semibold mb-2 block">Flavor</label>
          <Select
            value={selectedVariant?.flavor || ''}
            onValueChange={handleFlavorChange}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select flavor" />
            </SelectTrigger>
            <SelectContent>
              {flavors.map((flavor) => (
                <SelectItem key={flavor} value={flavor || ''}>
                  {flavor}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {selectedVariant && selectedVariant.priceModifier && parseFloat(selectedVariant.priceModifier) > 0 && (
        <div className="text-sm text-slate-400">
          <span className="text-cyan-400 font-semibold">
            +${parseFloat(selectedVariant.priceModifier).toFixed(2)}
          </span>
          {' '}for this option
        </div>
      )}
    </div>
  );
}
