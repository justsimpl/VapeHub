import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { Search, X, Calendar } from 'lucide-react';

interface ActivityFiltersProps {
  onFilterChange: (filters: FilterValues) => void;
  actionTypes: string[];
}

export interface FilterValues {
  startDate?: Date;
  endDate?: Date;
  action?: string;
  userId?: string;
  entityType?: string;
}

export function ActivityFilters({ onFilterChange, actionTypes }: ActivityFiltersProps) {
  const [filters, setFilters] = useState<FilterValues>({});

  const handleFilterChange = (newFilters: FilterValues) => {
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handleReset = () => {
    setFilters({});
    onFilterChange({});
  };

  const handleDateChange = (type: 'start' | 'end', value: string) => {
    const newFilters = { ...filters };
    if (value) {
      if (type === 'start') {
        newFilters.startDate = new Date(value + 'T00:00:00');
      } else {
        newFilters.endDate = new Date(value + 'T23:59:59');
      }
    } else {
      if (type === 'start') {
        delete newFilters.startDate;
      } else {
        delete newFilters.endDate;
      }
    }
    handleFilterChange(newFilters);
  };

  const activeFilters = Object.values(filters).filter((v) => v !== undefined && v !== '').length;

  return (
    <Card className="bg-slate-800/50 border-slate-700/50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-white">Filters</CardTitle>
          {activeFilters > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="text-slate-400 hover:text-slate-200 hover:bg-slate-700/30"
            >
              <X className="w-4 h-4 mr-1" />
              Clear ({activeFilters})
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Date Range */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Start Date</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                <input
                  type="date"
                  onChange={(e) => handleDateChange('start', e.target.value)}
                  className="w-full pl-10 pr-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">End Date</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                <input
                  type="date"
                  onChange={(e) => handleDateChange('end', e.target.value)}
                  className="w-full pl-10 pr-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                />
              </div>
            </div>
          </div>

          {/* Action Type */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Action Type</label>
            <select
              value={filters.action || ''}
              onChange={(e) =>
                handleFilterChange({
                  ...filters,
                  action: e.target.value || undefined,
                })
              }
              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
            >
              <option value="">All Actions</option>
              {actionTypes.map((action) => (
                <option key={action} value={action}>
                  {action.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>

          {/* Entity Type */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Entity Type</label>
            <select
              value={filters.entityType || ''}
              onChange={(e) =>
                handleFilterChange({
                  ...filters,
                  entityType: e.target.value || undefined,
                })
              }
              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
            >
              <option value="">All Entity Types</option>
              <option value="order">Order</option>
              <option value="user">User</option>
              <option value="product">Product</option>
              <option value="payment">Payment</option>
              <option value="wishlist">Wishlist</option>
            </select>
          </div>

          {/* User Search */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">User ID</label>
            <div className="relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
              <Input
                type="text"
                placeholder="Paste user ID..."
                value={filters.userId || ''}
                onChange={(e) =>
                  handleFilterChange({
                    ...filters,
                    userId: e.target.value || undefined,
                  })
                }
                className="pl-10 bg-slate-700 border-slate-600 text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:ring-cyan-500"
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
