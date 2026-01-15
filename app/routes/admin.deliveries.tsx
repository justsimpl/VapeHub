import type { MetaFunction } from 'react-router';
import { useNavigate } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/admin.deliveries';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { Button } from '~/components/ui/button';
import { Card } from '~/components/ui/card';
import { Input } from '~/components/ui/input';
import { Filter, MapPin, Phone, Navigation } from 'lucide-react';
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
    { title: 'Manage Local Deliveries - Admin - VapeHub' },
    { name: 'description', content: 'Manage local Dallas deliveries' },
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
  const search = url.searchParams.get('search') || undefined;

  const result = await caller.admin.getAllDeliveries({
    page,
    limit: 15,
    status,
    search,
  });

  return {
    user,
    deliveries: result.deliveries,
    total: result.total,
    page: result.page,
    totalPages: result.totalPages,
    filters: { status, search },
  };
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  assigned: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  on_the_way: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  arrived: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  completed: 'bg-green-500/20 text-green-300 border-green-500/30',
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

function getETA(eta: Date | null | undefined): string {
  if (!eta) return '-';
  const now = new Date();
  const target = new Date(eta);
  const diffMs = target.getTime() - now.getTime();

  if (diffMs < 0) return 'Overdue';

  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 60) return `${diffMins}m`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h`;

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d`;
}

export default function AdminDeliveriesPage({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();
  const [status, setStatus] = useState(loaderData.filters.status || '');
  const [search, setSearch] = useState(loaderData.filters.search || '');
  const [searchInput, setSearchInput] = useState(loaderData.filters.search || '');

  const applyFilters = () => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (search) params.set('search', search);
    navigate(`/admin/deliveries?${params.toString()}`);
  };

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      setSearch(searchInput);
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      if (searchInput) params.set('search', searchInput);
      navigate(`/admin/deliveries?${params.toString()}`);
    }
  };

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams();
    params.set('page', newPage.toString());
    if (status) params.set('status', status);
    if (search) params.set('search', search);
    navigate(`/admin/deliveries?${params.toString()}`);
  };

  const clearFilters = () => {
    navigate('/admin/deliveries');
    setStatus('');
    setSearch('');
    setSearchInput('');
  };

  const hasFilters = status || search;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white">Manage Local Deliveries</h1>
        <div className="text-sm text-slate-400">
          Total Deliveries: <span className="text-white font-semibold">{loaderData.total}</span>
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
              placeholder="Search by order ID, driver, customer..."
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
              <SelectItem value="assigned">Assigned</SelectItem>
              <SelectItem value="on_the_way">On the Way</SelectItem>
              <SelectItem value="arrived">Arrived</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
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

      {/* Deliveries Table */}
      {loaderData.deliveries.length > 0 ? (
        <>
          <Card className="bg-slate-800/50 border-slate-700/50 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-slate-700/50">
                  <TableHead className="text-slate-300">Order ID</TableHead>
                  <TableHead className="text-slate-300">Customer</TableHead>
                  <TableHead className="text-slate-300">Driver</TableHead>
                  <TableHead className="text-slate-300">Status</TableHead>
                  <TableHead className="text-slate-300">ETA</TableHead>
                  <TableHead className="text-slate-300">Location</TableHead>
                  <TableHead className="text-slate-300">Last Update</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loaderData.deliveries.map((delivery) => (
                  <TableRow key={delivery.id} className="border-slate-700/50 hover:bg-slate-700/30">
                    <TableCell className="font-mono text-cyan-400 text-sm">{delivery.orderIdShort}</TableCell>
                    <TableCell className="text-white text-sm">{delivery.customerName}</TableCell>
                    <TableCell className="text-slate-300 text-sm">
                      <div>
                        <p className="font-medium">{delivery.driverName || 'Unassigned'}</p>
                        {delivery.driverPhone && (
                          <a
                            href={`tel:${delivery.driverPhone}`}
                            className="text-xs text-cyan-400 hover:underline flex items-center gap-1"
                          >
                            <Phone className="w-3 h-3" />
                            {delivery.driverPhone}
                          </a>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span
                        className={`px-3 py-1 rounded text-xs font-semibold border ${
                          STATUS_COLORS[delivery.status] || STATUS_COLORS.pending
                        }`}
                      >
                        {delivery.status.split('_').join(' ').toUpperCase()}
                      </span>
                    </TableCell>
                    <TableCell className="text-slate-300 text-sm font-semibold">
                      {getETA(delivery.estimatedArrival)}
                    </TableCell>
                    <TableCell className="text-slate-300 text-sm">
                      {delivery.currentLat && delivery.currentLng ? (
                        <a
                          href={`https://maps.google.com/?q=${delivery.currentLat},${delivery.currentLng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-cyan-400 hover:underline"
                        >
                          <Navigation className="w-3 h-3" />
                          View Map
                        </a>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell className="text-slate-300 text-sm">{formatDate(delivery.lastUpdated)}</TableCell>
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
          <MapPin className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <p className="text-slate-400">No deliveries found matching your filters.</p>
        </Card>
      )}
    </div>
  );
}
