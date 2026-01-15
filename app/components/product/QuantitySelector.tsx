import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { Minus, Plus } from 'lucide-react';
import { useState, useEffect } from 'react';

interface QuantitySelectorProps {
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  min?: number;
  max: number;
  disabled?: boolean;
}

export function QuantitySelector({
  quantity,
  onQuantityChange,
  min = 1,
  max,
  disabled = false
}: QuantitySelectorProps) {
  const [inputValue, setInputValue] = useState(String(quantity));

  useEffect(() => {
    setInputValue(String(quantity));
  }, [quantity]);

  const handleDecrement = () => {
    const newQuantity = Math.max(min, quantity - 1);
    onQuantityChange(newQuantity);
  };

  const handleIncrement = () => {
    const newQuantity = Math.min(max, quantity + 1);
    onQuantityChange(newQuantity);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const handleInputBlur = () => {
    const parsed = parseInt(inputValue, 10);
    if (isNaN(parsed)) {
      setInputValue(String(quantity));
    } else {
      const clamped = Math.max(min, Math.min(max, parsed));
      onQuantityChange(clamped);
      setInputValue(String(clamped));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleInputBlur();
    }
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-semibold">Quantity</label>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          onClick={handleDecrement}
          disabled={disabled || quantity <= min}
          className="h-10 w-10"
        >
          <Minus className="h-4 w-4" />
        </Button>

        <Input
          type="number"
          min={min}
          max={max}
          value={inputValue}
          onChange={handleInputChange}
          onBlur={handleInputBlur}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          className="h-10 w-16 text-center"
        />

        <Button
          variant="outline"
          size="icon"
          onClick={handleIncrement}
          disabled={disabled || quantity >= max}
          className="h-10 w-10"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {max > 0 && max < 100 && (
        <p className="text-xs text-slate-400">
          Only {max} {max === 1 ? 'item' : 'items'} available
        </p>
      )}
    </div>
  );
}
