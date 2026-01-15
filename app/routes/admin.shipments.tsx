import type { MetaFunction } from 'react-router';
import { useNavigate } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/admin.shipments';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { Button } from '~/components/ui/button';
import { Card } from '~/components/ui/card';
import { Input } from '~/components/ui/input';
import { Filter, Truck, Copy, ExternalLink } from 'lucide-react';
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
    { title: 'Track Shipments - Admin - VapeHub' },
    { name: 'description', content: 'Track and manage shipments' },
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
  const carrier = url.searchParams.get('carrier') || undefined;
  const status = url.searchParams.get('status') || undefined;
  const search = url.searchParams.get('search') || undefined;

  const result = await caller.admin.getAllShipments({
    page,
    limit: 15,
    carrier,
    status,
    search,
  });

  return {
    user,
    shipments: result.shipments,
    total: result.total,
    page: result.page,
    totalPages: result.totalPages,
    filters: { carrier, status, search },
  };
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  picked_up: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  in_transit: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  out_for_delivery: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  delivered: 'bg-green-500/20 text-green-300 border-green-500/30',
  failed: 'bg-red-500/20 text-red-300 border-red-500/30',
};

function formatDate(date: Date | null | undefined): string {
  if (!date) return '-';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
}

export default function AdminShipmentsPage({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();
  const [carrier, setCarrier] = useState(loaderData.filters.carrier || '');
  const [status, setStatus] = useState(loaderData.filters.status || '');
  const [search, setSearch] = useState(loaderData.filters.search || '');
  const [searchInput, setSearchInput] = useState(loaderData.filters.search || '');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const applyFilters = () => {
    const params = new URLSearchParams();
    if (carrier) params.set('carrier', carrier);
    if (status) params.set('status', status);
    if (search) params.set('search', search);
    navigate(`/admin/shipments?${params.toString()}`);
  };

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      setSearch(searchInput);
      const params = new URLSearchParams();
      if (carrier) params.set('carrier', carrier);
      if (status) params.set('status', status);
      if (searchInput) params.set('search', searchInput);
      navigate(`/admin/shipments?${params.toString()}`);
    }
  };

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams();
    params.set('page', newPage.toString());
    if (carrier) params.set('carrier', carrier);
    if (status) params.set('status', status);
    if (search) params.set('search', search);
    navigate(`/admin/shipments?${params.toString()}`);
  };

  const clearFilters = () => {
    navigate('/admin/shipments');
    setCarrier('');
    setStatus('');
    setSearch('');
    setSearchInput('');
  };

  const hasFilters = carrier || status || search;

  const copyToClipboard = (text: string | null, id: string) => {
    if (text) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white">Track Shipments</h1>
        <div className="text-sm text-slate-400">
          Total Shipments: <span className="text-white font-semibold">{loaderData.total}</span>
        </div>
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
              placeholder="Search by order ID, tracking #, customer..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={handleSearch}
              className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
            />
          </div>

          {/* Carrier Filter */}
          <Select value={carrier || 'all'} onValueChange={(val) => setCarrier(val === 'all' ? '' : val)}>
            <SelectTrigger className="bg-slate-700 border-slate-600">
              <SelectValue placeholder="All Carriers" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              <SelectItem value="all">All Carriers</SelectItem>
              <SelectItem value="USPS">USPS</SelectItem>
              <SelectItem value="UPS">UPS</SelectItem>
              <SelectItem value="FedEx">FedEx</SelectItem>
              <SelectItem value="DHL">DHL</SelectItem>
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select value={status || 'all'} onValueChange={(val) => setStatus(val === 'all' ? '' : val)}>
            <SelectTrigger className="bg-slate-700 border-slate-600">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="picked_up">Picked Up</SelectItem>
              <SelectItem value="in_transit">In Transit</SelectItem>
              <SelectItem value="out_for_delivery">Out for Delivery</SelectItem>
              <SelectItem value="delivered">Delivered</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-2 mt-4">
          <Button onClick={applyFilters} className="bg-cyan-600 hover:bg-cyan-500">
            Apply Filters
          </Button>
          {hasFilters && (
            <Button onClick={clearFilters} variant="outline" className="border-slate-600 text-slate-400">
              Clear All
            </Button>
          )}
        </div>
      </Card>

      {/* Shipments Table */}
      {loaderData.shipments.length > 0 ? (
        <>
          <Card className="bg-slate-800/50 border-slate-700/50 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-slate-700/50">
                  <TableHead className="text-slate-300">Order ID</TableHead>
                  <TableHead className="text-slate-300">Customer</TableHead>
                  <TableHead className="text-slate-300">Carrier</TableHead>
                  <TableHead className="text-slate-300">Tracking Number</TableHead>
                  <TableHead className="text-slate-300">Status</TableHead>
                  <TableHead className="text-slate-300">Shipped</TableHead>
                  <TableHead className="text-slate-300">Delivered</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loaderData.shipments.map((shipment) => (
                  <TableRow key={shipment.id} className="border-slate-700/50 hover:bg-slate-700/30">
                    <TableCell className="font-mono text-cyan-400 text-sm">{shipment.orderIdShort}</TableCell>
                    <TableCell className="text-white text-sm">{shipment.customerName}</TableCell>
                    <TableCell className="text-slate-300 text-sm">{shipment.carrier || '-'}</TableCell>
                    <TableCell className="text-slate-300 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-mono">{shipment.trackingNumber || '-'}</span>
                        {shipment.trackingNumber && (
                          <div className="flex gap-1">
                            <button
                              onClick={() => copyToClipboard(shipment.trackingNumber, shipment.id)}
                              className="p-1 hover:bg-slate-600 rounded"
                              title="Copy tracking number"
                            >
                              <Copy className="w-4 h-4 text-slate-400" />
                            </button>
                            {shipment.trackingUrl && (
                              <a
                                href={shipment.trackingUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1 hover:bg-slate-600 rounded"
                                title="View tracking"
                              >
                                <ExternalLink className="w-4 h-4 text-cyan-400" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span
                        className={`px-3 py-1 rounded text-xs font-semibold border ${
                          STATUS_COLORS[shipment.status] || STATUS_COLORS.pending
                        }`}
                      >
                        {shipment.status.split('_').join(' ').toUpperCase()}
                      </span>
                    </TableCell>
                    <TableCell className="text-slate-300 text-sm">{formatDate(shipment.shippedAt)}</TableCell>
                    <TableCell className="text-slate-300 text-sm">{formatDate(shipment.deliveredAt)}</TableCell>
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

                  {Array.from({ length: loaderData.totalPages }, (_, i) => i + 1).map((p) => (
                    <PaginationItem key={p}>
                      {p === loaderData.page ? (
                        <span className="px-3 py-1 rounded-md bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-sm">
                          {p}
                        </span>
                      ) : (
                        <PaginationLink onClick={() => handlePageChange(p)} className="cursor-pointer">
                          {p}
                        </PaginationLink>
                      )}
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
            </div>
          )}
        </>
      ) : (
        <Card className="bg-slate-800/50 border-slate-700/50 p-8 text-center">
          <Truck className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <p className="text-slate-400">No shipments found matching your filters.</p>
        </Card>
      )}
    </div>
  );
}
