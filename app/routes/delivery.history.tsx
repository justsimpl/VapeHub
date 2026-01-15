import type { Route } from './+types/delivery.history';
import { callTrpc } from '~/utils/trpc.server';
import { DeliveryStatusBadge } from '~/components/delivery/DeliveryStatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card';
import { DollarSign, MapPin, Calendar } from 'lucide-react';
import { useState, useEffect } from 'react';

const DEFAULT_PAGE = 1;
const PAGE_SIZE = 10;

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const deliveryHistory = await caller.deliveryPartner.getDeliveryHistory({
    page: DEFAULT_PAGE,
    limit: PAGE_SIZE,
  });
  return { deliveryHistory };
}

export default function DeliveryHistory({ loaderData }: Route.ComponentProps) {
  const [currentPage, setCurrentPage] = useState(DEFAULT_PAGE);
  const { deliveryHistory } = loaderData;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Delivery History</h1>
        <p className="text-slate-400">
          {deliveryHistory.total} total deliveries
        </p>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur">
          <CardContent className="pt-6">
            <p className="text-sm text-slate-400 mb-1">Total Deliveries</p>
            <p className="text-3xl font-bold text-white">{deliveryHistory.total}</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur">
          <CardContent className="pt-6">
            <p className="text-sm text-slate-400 mb-1">Total Pages</p>
            <p className="text-3xl font-bold text-cyan-400">{deliveryHistory.totalPages}</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur">
          <CardContent className="pt-6">
            <p className="text-sm text-slate-400 mb-1">Current Page</p>
            <p className="text-3xl font-bold text-purple-400">{deliveryHistory.page}</p>
          </CardContent>
        </Card>
      </div>

      {/* Deliveries Table */}
      {deliveryHistory.data.length > 0 ? (
        <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-700/50 bg-slate-900/30">
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-400">Order ID</th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-400">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-400">Pickup</th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-400">Delivery</th>
                    <th className="px-6 py-4 text-right text-xs font-medium text-slate-400">Earnings</th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-slate-400">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/30">
                  {deliveryHistory.data.map((delivery) => (
                    <tr key={delivery.id} className="hover:bg-slate-700/20 transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-mono text-sm text-white">
                          {delivery.orderId?.substring(0, 8).toUpperCase()}...
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <DeliveryStatusBadge status={delivery.status as any} />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                          <p className="text-sm text-slate-300 line-clamp-2">
                            {delivery.pickupAddress || 'VapeHub Store'}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                          <p className="text-sm text-slate-300 line-clamp-2">
                            {delivery.dropoffAddress || 'Customer Address'}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="space-y-1">
                          <p className="font-semibold text-emerald-400">
                            ${delivery.actualEarnings ? delivery.actualEarnings.toFixed(2) : delivery.estimatedEarnings.toFixed(2)}
                          </p>
                          {delivery.tip > 0 && (
                            <p className="text-xs text-slate-400">
                              +${delivery.tip.toFixed(2)} tip
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-slate-400">
                          {delivery.deliveredAt
                            ? new Date(delivery.deliveredAt).toLocaleDateString()
                            : new Date(delivery.createdAt).toLocaleDateString()}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur">
          <CardContent className="py-12">
            <div className="text-center">
              <Calendar className="w-12 h-12 text-slate-600 mx-auto mb-3 opacity-50" />
              <h3 className="text-lg font-semibold text-white mb-2">No Delivery History</h3>
              <p className="text-slate-400">
                You haven't completed any deliveries yet.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pagination */}
      {deliveryHistory.totalPages > 1 && (
        <div className="flex justify-center gap-2 pt-4">
          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(1)}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            First
          </button>
          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(currentPage - 1)}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>

          {Array.from({ length: deliveryHistory.totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              className={`px-4 py-2 rounded-lg transition-colors ${
                currentPage === page
                  ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white'
                  : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
            >
              {page}
            </button>
          ))}

          <button
            disabled={currentPage === deliveryHistory.totalPages}
            onClick={() => setCurrentPage(currentPage + 1)}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
          <button
            disabled={currentPage === deliveryHistory.totalPages}
            onClick={() => setCurrentPage(deliveryHistory.totalPages)}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Last
          </button>
        </div>
      )}
    </div>
  );
}
