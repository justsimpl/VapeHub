import { useState, useCallback, useEffect } from 'react';
import { Input } from '~/components/ui/input';
import { Button } from '~/components/ui/button';
import { Search, X } from 'lucide-react';
import { sanitizeSearchInput } from '~/utils/sanitize';

interface ProductSearchProps {
  onSearch: (query: string) => void;
  initialQuery?: string;
}

export function ProductSearch({ onSearch, initialQuery = '' }: ProductSearchProps) {
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [displayTerm, setDisplayTerm] = useState(initialQuery);

  // Debounced search handler
  useEffect(() => {
    const timer = setTimeout(() => {
      const sanitized = sanitizeSearchInput(searchTerm);
      if (sanitized !== displayTerm) {
        setDisplayTerm(sanitized);
        onSearch(sanitized);
      } else if (sanitized === '' && displayTerm !== '') {
        setDisplayTerm('');
        onSearch('');
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm, displayTerm, onSearch]);

  const handleClear = useCallback(() => {
    setSearchTerm('');
    setDisplayTerm('');
    onSearch('');
  }, [onSearch]);

  return (
    <div className="relative mb-6">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
        <Input
          type="text"
          placeholder="Search products by name, brand, or description..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 pr-10 bg-slate-800/50 border-slate-700 focus:border-cyan-500 focus:ring-cyan-500/20"
        />
        {searchTerm && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClear}
            className="absolute right-1 top-1/2 transform -translate-y-1/2"
          >
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
