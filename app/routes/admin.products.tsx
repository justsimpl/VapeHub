import type { MetaFunction } from 'react-router';
import { useNavigate, Link } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/admin.products';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { Button } from '~/components/ui/button';
import { Card } from '~/components/ui/card';
import { Input } from '~/components/ui/input';
import {
  ChevronRight,
  Plus,
  Upload,
  Trash2,
  Edit2,
  Star,
  TrendingUp,
  AlertCircle,
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '~/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '~/components/ui/select';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '~/components/ui/pagination';

export const meta: MetaFunction = () => {
  return [
    { title: 'Products - Admin - VapeHub' },
    { name: 'description', content: 'Manage products' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user || user.role !== 'admin') {
    return redirect('/');
  }

  const url = new URL(request.url);
  const page = parseInt(url.searchParams.get('page') || '1');
  const category = url.searchParams.get('category') || undefined;
  const brand = url.searchParams.get('brand') || undefined;
  const promotionParam = url.searchParams.get('promotion');
  const promotion = (promotionParam as 'featured' | 'onSale' | 'newArrival' | 'outOfStock' | undefined) || undefined;
  const search = url.searchParams.get('search') || undefined;

  const result = await caller.admin.getAllProducts({
    page,
    limit: 15,
    category,
    brand,
    promotion,
    search,
  });

  return {
    user,
    products: result.products,
    total: result.total,
    page: result.page,
    totalPages: result.totalPages,
    filters: { category, brand, promotion, search },
  };
}

const PROMOTION_COLORS: Record<string, string> = {
  featured: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  onSale: 'bg-red-500/20 text-red-300 border-red-500/30',
  newArrival: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  outOfStock: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
};

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export default function AdminProductsPage({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();
  const [category, setCategory] = useState(loaderData.filters.category || '');
  const [brand, setBrand] = useState(loaderData.filters.brand || '');
  const [promotion, setPromotion] = useState(loaderData.filters.promotion || '');
  const [search, setSearch] = useState(loaderData.filters.search || '');
  const [searchInput, setSearchInput] = useState(loaderData.filters.search || '');

  const applyFilters = () => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (brand) params.set('brand', brand);
    if (promotion) params.set('promotion', promotion);
    if (search) params.set('search', search);
    navigate(`/admin/products?${params.toString()}`);
  };

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      setSearch(searchInput);
      const params = new URLSearchParams();
      if (category) params.set('category', category);
      if (brand) params.set('brand', brand);
      if (promotion) params.set('promotion', promotion);
      if (searchInput) params.set('search', searchInput);
      navigate(`/admin/products?${params.toString()}`);
    }
  };

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams();
    params.set('page', page.toString());
    if (category) params.set('category', category);
    if (brand) params.set('brand', brand);
    if (promotion) params.set('promotion', promotion);
    if (search) params.set('search', search);
    navigate(`/admin/products?${params.toString()}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Products</h1>
          <p className="text-slate-400 mt-1">Manage your product catalog</p>
        </div>
        <div className="flex gap-3">
          <Button
            variant="outline"
            className="border-slate-600 text-slate-300 hover:bg-cyan-500/10 gap-2"
            onClick={() => navigate('/admin/products?action=bulk-import')}
          >
            <Upload className="w-4 h-4" />
            Bulk Import
          </Button>
          <Button
            className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 gap-2"
            onClick={() => navigate('/admin/products/new')}
          >
            <Plus className="w-4 h-4" />
            Add Product
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-slate-800/50 border-slate-700/50 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">Total Products</p>
              <p className="text-2xl font-bold text-white mt-1">{loaderData.total}</p>
            </div>
            <TrendingUp className="w-8 h-8 text-cyan-500/50" />
          </div>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">Featured</p>
              <p className="text-2xl font-bold text-purple-400 mt-1">
                {loaderData.products.filter((p: any) => p.isFeatured).length}
              </p>
            </div>
            <Star className="w-8 h-8 text-purple-500/50" />
          </div>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">On Sale</p>
              <p className="text-2xl font-bold text-red-400 mt-1">
                {loaderData.products.filter((p: any) => p.isOnSale).length}
              </p>
            </div>
            <TrendingUp className="w-8 h-8 text-red-500/50" />
          </div>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">Low Stock</p>
              <p className="text-2xl font-bold text-amber-400 mt-1">
                {loaderData.products.filter((p: any) => p.inventory < 10).length}
              </p>
            </div>
            <AlertCircle className="w-8 h-8 text-amber-500/50" />
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className="bg-slate-800/50 border-slate-700/50 p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <Input
            placeholder="Search products..."
            className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-500"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={handleSearch}
          />

          <Select value={category || 'all'} onValueChange={(val) => setCategory(val === 'all' ? '' : val)}>
            <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="vape-devices">Vape Devices</SelectItem>
              <SelectItem value="e-liquids">E-Liquids</SelectItem>
              <SelectItem value="accessories">Accessories</SelectItem>
            </SelectContent>
          </Select>

          <Select value={brand || 'all'} onValueChange={(val) => setBrand(val === 'all' ? '' : val)}>
            <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
              <SelectValue placeholder="Brand" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Brands</SelectItem>
              <SelectItem value="brand1">Brand 1</SelectItem>
              <SelectItem value="brand2">Brand 2</SelectItem>
            </SelectContent>
          </Select>

          <Select value={promotion || 'all'} onValueChange={(val) => setPromotion(val === 'all' ? '' : (val as any))}>
            <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
              <SelectValue placeholder="Promotion" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Products</SelectItem>
              <SelectItem value="featured">Featured</SelectItem>
              <SelectItem value="onSale">On Sale</SelectItem>
              <SelectItem value="newArrival">New Arrival</SelectItem>
              <SelectItem value="outOfStock">Out of Stock</SelectItem>
            </SelectContent>
          </Select>

          <Button
            className="bg-cyan-600 hover:bg-cyan-500"
            onClick={applyFilters}
          >
            Apply Filters
          </Button>
        </div>
      </Card>

      {/* Products Table */}
      <Card className="bg-slate-800/50 border-slate-700/50 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-slate-700/50 hover:bg-transparent">
                <TableHead className="text-slate-300">Product</TableHead>
                <TableHead className="text-slate-300">Price</TableHead>
                <TableHead className="text-slate-300">Inventory</TableHead>
                <TableHead className="text-slate-300">Promotions</TableHead>
                <TableHead className="text-slate-300 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loaderData.products.map((product) => (
                <TableRow key={product.id} className="border-slate-700/50 hover:bg-slate-700/20">
                  <TableCell className="text-slate-200">
                    <div className="flex items-center gap-3">
                      {product.thumbnailUrl && (
                        <img
                          src={product.thumbnailUrl}
                          alt={product.name}
                          className="w-10 h-10 rounded object-cover"
                        />
                      )}
                      <div>
                        <p className="font-medium">{product.name}</p>
                        <p className="text-xs text-slate-400">{product.category}</p>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="text-slate-200">
                    <div>
                      <p className="font-medium">{formatCurrency(product.price)}</p>
                      {product.isOnSale && product.salePrice && (
                        <p className="text-xs text-red-400">
                          Sale: {formatCurrency(product.salePrice)}
                        </p>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="text-slate-200">
                    <div
                      className={`inline-block px-2 py-1 rounded text-sm ${
                        product.inventory < 10
                          ? 'bg-red-500/20 text-red-300'
                          : 'bg-green-500/20 text-green-300'
                      }`}
                    >
                      {product.inventory} units
                    </div>
                  </TableCell>

                  <TableCell className="text-slate-200">
                    <div className="flex gap-1 flex-wrap">
                      {product.isFeatured && (
                        <span className="text-xs px-2 py-1 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          Featured
                        </span>
                      )}
                      {product.isOnSale && (
                        <span className="text-xs px-2 py-1 rounded bg-red-500/20 text-red-300 border border-red-500/30">
                          Sale
                        </span>
                      )}
                      {product.isNewArrival && (
                        <span className="text-xs px-2 py-1 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                          New
                        </span>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-cyan-400 hover:bg-cyan-500/10"
                        onClick={() => navigate(`/admin/products/${product.id}`)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {loaderData.products.length === 0 && (
          <div className="p-8 text-center">
            <p className="text-slate-400">No products found</p>
          </div>
        )}
      </Card>

      {/* Pagination */}
      {loaderData.totalPages > 1 && (
        <Pagination>
          <PaginationContent>
            {loaderData.page > 1 && (
              <PaginationItem>
                <PaginationPrevious
                  onClick={() => handlePageChange(loaderData.page - 1)}
                  className="cursor-pointer"
                />
              </PaginationItem>
            )}

            {Array.from({ length: loaderData.totalPages }, (_, i) => i + 1).map((p: number) => (
              <PaginationItem key={p}>
                <PaginationLink
                  onClick={() => handlePageChange(p)}
                  isActive={p === loaderData.page}
                  className="cursor-pointer"
                >
                  {p}
                </PaginationLink>
              </PaginationItem>
            ))}

            {loaderData.page < loaderData.totalPages && (
              <PaginationItem>
                <PaginationNext
                  onClick={() => handlePageChange(loaderData.page + 1)}
                  className="cursor-pointer"
                />
              </PaginationItem>
            )}
          </PaginationContent>
        </Pagination>
      )}
    </div>
  );
}
