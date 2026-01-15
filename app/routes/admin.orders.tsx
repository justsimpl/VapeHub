import type { MetaFunction } from 'react-router';
import { useNavigate, Link } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/admin.orders';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { Button } from '~/components/ui/button';
import { Card } from '~/components/ui/card';
import { Input } from '~/components/ui/input';
import {
  ChevronRight,
  Filter,
  Package,
  Clock,
  Truck,
  CheckCircle,
  XCircle,
  DollarSign,
  TrendingUp,
  Download,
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
    { title: 'Orders - Admin - VapeHub' },
    { name: 'description', content: 'Manage customer orders' },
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
  const status = url.searchParams.get('status') || undefined;
  const fulfillmentType = url.searchParams.get('fulfillmentType') || undefined;
  const search = url.searchParams.get('search') || undefined;

  const [result, stats] = await Promise.all([
    caller.admin.getAllOrders({
      page,
      limit: 15,
      status,
      fulfillmentType,
      search,
    }),
    caller.admin.getOrderStats(),
  ]);

  return {
    user,
    orders: result.orders,
    total: result.total,
    page: result.page,
    totalPages: result.totalPages,
    filters: { status, fulfillmentType, search },
    stats,
  };
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  confirmed: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  processing: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  shipped: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  out_for_delivery: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  delivered: 'bg-green-500/20 text-green-300 border-green-500/30',
  cancelled: 'bg-red-500/20 text-red-300 border-red-500/30',
};

function formatCurrency(amount: string | number): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(num);
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(date));
}

export default function AdminOrdersPage({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();
  const [status, setStatus] = useState(loaderData.filters.status || '');
  const [fulfillmentType, setFulfillmentType] = useState(
    loaderData.filters.fulfillmentType || ''
  );
  const [search, setSearch] = useState(loaderData.filters.search || '');
  const [searchInput, setSearchInput] = useState(loaderData.filters.search || '');
  const [exporting, setExporting] = useState(false);

  const applyFilters = () => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (fulfillmentType) params.set('fulfillmentType', fulfillmentType);
    if (search) params.set('search', search);
    navigate(`/admin/orders?${params.toString()}`);
  };

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      setSearch(searchInput);
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      if (fulfillmentType) params.set('fulfillmentType', fulfillmentType);
      if (searchInput) params.set('search', searchInput);
      navigate(`/admin/orders?${params.toString()}`);
    }
  };

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams();
    params.set('page', page.toString());
    if (status) params.set('status', status);
    if (fulfillmentType) params.set('fulfillmentType', fulfillmentType);
    if (search) params.set('search', search);
    navigate(`/admin/orders?${params.toString()}`);
  };

  const clearFilters = () => {
    navigate('/admin/orders');
    setStatus('');
    setFulfillmentType('');
    setSearch('');
    setSearchInput('');
  };

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      // Build query string for tRPC
      const queryParams = new URLSearchParams();
      const input = {
        status: status ? [status] : undefined,
        fulfillmentType: fulfillmentType ? [fulfillmentType] : undefined,
      };
      queryParams.set('input', JSON.stringify(input));

      // Call the export API using tRPC query endpoint
      const response = await fetch(`/api/trpc/admin.exportOrdersCSV?${queryParams.toString()}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) throw new Error('Export failed');

      const data = await response.json();
      const csvData = data.result.data.csvData;

      const csvContent = csvData.map(
        (row: any) =>
          `"${row.orderId}","${row.customerName}","${row.email}","${row.date}","${row.status}","${row.fulfillmentType}","${row.subtotal}","${row.tax}","${row.shippingCost}","${row.total}","${row.paymentMethod}","${row.trackingNumber}","${row.itemsCount}"`
      );

      const header =
        '"Order ID","Customer Name","Email","Date","Status","Fulfillment Type","Subtotal","Tax","Shipping","Total","Payment Method","Tracking Number","Items Count"';
      const csv = [header, ...csvContent].join('\n');

      // Create blob and download
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `orders-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export orders');
    } finally {
      setExporting(false);
    }
  };

  const hasFilters = status || fulfillmentType || search;

  const stats = loaderData.stats;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white">Orders</h1>
        <div className="flex items-center gap-4">
          <Button
            onClick={handleExportCSV}
            disabled={exporting}
            className="bg-green-600 hover:bg-green-500"
          >
            <Download className="w-4 h-4 mr-2" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </Button>
          <div className="text-sm text-slate-400">
            Total Orders: <span className="text-white font-semibold">{loaderData.total}</span>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card className="bg-slate-800/50 border-slate-700/50 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/20">
              <Package className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{stats.total}</p>
              <p className="text-xs text-slate-400">Total</p>
            </div>
          </div>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700/50 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-yellow-500/20">
              <Clock className="w-5 h-5 text-yellow-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{stats.pending}</p>
              <p className="text-xs text-slate-400">Pending</p>
            </div>
          </div>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700/50 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-500/20">
              <TrendingUp className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{stats.processing}</p>
              <p className="text-xs text-slate-400">Processing</p>
            </div>
          </div>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700/50 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/20">
              <Truck className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{stats.shipped}</p>
              <p className="text-xs text-slate-400">Shipped</p>
            </div>
          </div>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700/50 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-500/20">
              <CheckCircle className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{stats.delivered}</p>
              <p className="text-xs text-slate-400">Delivered</p>
            </div>
          </div>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700/50 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-500/20">
              <XCircle className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{stats.cancelled}</p>
              <p className="text-xs text-slate-400">Cancelled</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className="bg-slate-800/50 border-slate-700/50 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-slate-400" />
          <h3 className="text-sm font-semibold text-white">Filters</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          <div className="md:col-span-2">
            <Input
              placeholder="Search by order ID, customer, email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={handleSearch}
              className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
            />
          </div>

          {/* Status Filter */}
          <Select value={status || 'all'} onValueChange={(val) => setStatus(val === 'all' ? '' : val)}>
            <SelectTrigger className="bg-slate-700 border-slate-600">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="processing">Processing</SelectItem>
              <SelectItem value="shipped">Shipped</SelectItem>
              <SelectItem value="out_for_delivery">Out for Delivery</SelectItem>
              <SelectItem value="delivered">Delivered</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>

          {/* Fulfillment Type Filter */}
          <Select value={fulfillmentType || 'all'} onValueChange={(val) => setFulfillmentType(val === 'all' ? '' : val)}>
            <SelectTrigger className="bg-slate-700 border-slate-600">
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="shipping">Shipping</SelectItem>
              <SelectItem value="pickup">Pickup</SelectItem>
              <SelectItem value="delivery">Delivery</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-2 mt-4">
          <Button
            onClick={applyFilters}
            className="bg-cyan-600 hover:bg-cyan-500"
          >
            Apply Filters
          </Button>
          {hasFilters && (
            <Button
              onClick={clearFilters}
              variant="outline"
              className="border-slate-600 text-slate-400"
            >
              Clear All
            </Button>
          )}
        </div>
      </Card>

      {/* Orders Table */}
      {loaderData.orders.length > 0 ? (
        <>
          <Card className="bg-slate-800/50 border-slate-700/50 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-slate-700/50">
                  <TableHead className="text-slate-300">Order ID</TableHead>
                  <TableHead className="text-slate-300">Customer</TableHead>
                  <TableHead className="text-slate-300">Date</TableHead>
                  <TableHead className="text-slate-300 text-right">Total</TableHead>
                  <TableHead className="text-slate-300">Status</TableHead>
                  <TableHead className="text-slate-300">Type</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loaderData.orders.map((order) => (
                  <TableRow
                    key={order.id}
                    className="border-slate-700/50 hover:bg-slate-700/30 transition-colors cursor-pointer"
                    onClick={() => navigate(`/admin/orders/${order.id}`)}
                  >
                    <TableCell className="font-mono text-cyan-400 text-sm">
                      {order.id.slice(0, 8).toUpperCase()}
                    </TableCell>
                    <TableCell className="text-white">
                      <div>
                        <p className="font-medium">{order.customerName}</p>
                        <p className="text-sm text-slate-400">{order.customerEmail}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-slate-300">
                      {formatDate(order.createdAt)}
                    </TableCell>
                    <TableCell className="text-white font-semibold text-right">
                      {formatCurrency(order.total)}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`px-3 py-1 rounded text-xs font-semibold border ${
                          STATUS_COLORS[order.status] || STATUS_COLORS.pending
                        }`}
                      >
                        {order.status.split('_').join(' ').toUpperCase()}
                      </span>
                    </TableCell>
                    <TableCell className="text-slate-400">
                      <span className="capitalize">{order.fulfillmentType}</span>
                    </TableCell>
                    <TableCell>
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          {/* Pagination */}
          {loaderData.totalPages > 1 && (
            <div className="flex justify-center">
              <Pagination>
                <PaginationContent className="gap-1">
                  {loaderData.page > 1 && (
                    <PaginationItem>
                      <PaginationPrevious
                        onClick={() => handlePageChange(loaderData.page - 1)}
                        className="cursor-pointer"
                      />
                    </PaginationItem>
                  )}

                  {Array.from({ length: loaderData.totalPages }, (_, i) => i + 1).map(
                    (p) => (
                      <PaginationItem key={p}>
                        {p === loaderData.page ? (
                          <span className="px-3 py-1 rounded-md bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-sm">
                            {p}
                          </span>
                        ) : (
                          <PaginationLink
                            onClick={() => handlePageChange(p)}
                            className="cursor-pointer"
                          >
                            {p}
                          </PaginationLink>
                        )}
                      </PaginationItem>
                    )
                  )}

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
            </div>
          )}
        </>
      ) : (
        <Card className="bg-slate-800/50 border-slate-700/50 p-8 text-center">
          <p className="text-slate-400">No orders found matching your filters.</p>
        </Card>
      )}
    </div>
  );
}
