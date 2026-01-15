import type { Route } from './+types/delivery.active';
import { callTrpc } from '~/utils/trpc.server';
import { DeliveryStatusBadge } from '~/components/delivery/DeliveryStatusBadge';
import { Button } from '~/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card';
import { MapPin, Clock, DollarSign, Package } from 'lucide-react';
import { useNavigate } from 'react-router';

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const activeDeliveries = await caller.deliveryPartner.getActiveDeliveries();
  return { activeDeliveries };
}

export default function ActiveDeliveries({ loaderData }: Route.ComponentProps) {
  const { activeDeliveries } = loaderData;
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Active Deliveries</h1>
        <p className="text-slate-400">
          {activeDeliveries.length} active {activeDeliveries.length === 1 ? 'delivery' : 'deliveries'}
        </p>
      </div>

      {/* Deliveries List */}
      {activeDeliveries.length > 0 ? (
        <div className="space-y-4">
          {activeDeliveries.map((delivery) => (
            <Card
              key={delivery.id}
              className="bg-slate-800/50 border-slate-700/50 backdrop-blur hover:border-cyan-500/30 transition-colors"
            >
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  {/* Order Info */}
                  <div className="md:col-span-5 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Order ID</p>
                        <p className="font-mono text-sm text-white">
                          {delivery.orderId?.substring(0, 8).toUpperCase()}...
                        </p>
                      </div>
                      <DeliveryStatusBadge status={delivery.status} />
                    </div>

                    {/* Pickup Address */}
                    <div>
                      <p className="text-xs text-slate-500 mb-1">Pickup Location</p>
                      <div className="flex gap-2">
                        <div className="w-3 h-3 rounded-full bg-green-500 mt-1 flex-shrink-0" />
                        <p className="text-sm text-white line-clamp-2">
                          {delivery.pickupAddress || 'VapeHub Store'}
                        </p>
                      </div>
                    </div>

                    {/* Dropoff Address */}
                    <div>
                      <p className="text-xs text-slate-500 mb-1">Delivery Location</p>
                      <div className="flex gap-2">
                        <div className="w-3 h-3 rounded-full bg-red-500 mt-1 flex-shrink-0" />
                        <p className="text-sm text-white line-clamp-2">
                          {delivery.dropoffAddress || 'Customer Address'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Distance & Duration */}
                  <div className="md:col-span-3 space-y-4">
                    <div>
                      <p className="text-xs text-slate-500 mb-1 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4" />
                        Distance
                      </p>
                      <p className="text-lg font-bold text-cyan-400">
                        {delivery.estimatedDistance.toFixed(1)} mi
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500 mb-1 flex items-center gap-1.5">
                        <Clock className="w-4 h-4" />
                        Est. Duration
                      </p>
                      <p className="text-lg font-bold text-orange-400">
                        {delivery.estimatedDuration || '~'} min
                      </p>
                    </div>
                  </div>

                  {/* Earnings & Actions */}
                  <div className="md:col-span-4 flex flex-col justify-between">
                    <div>
                      <p className="text-xs text-slate-500 mb-1 flex items-center gap-1.5">
                        <DollarSign className="w-4 h-4" />
                        Estimated Earnings
                      </p>
                      <div className="flex items-baseline gap-2">
                        <p className="text-2xl font-bold text-emerald-400">
                          ${delivery.estimatedEarnings.toFixed(2)}
                        </p>
                        {delivery.tip > 0 && (
                          <p className="text-sm text-slate-400">
                            + ${delivery.tip.toFixed(2)} tip
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/delivery/route/${delivery.id}`)}
                        className="bg-slate-800 hover:bg-slate-700 border-slate-700"
                      >
                        <MapPin className="w-4 h-4 mr-2" />
                        View Route
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => navigate(`/delivery/active/${delivery.id}`)}
                        className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
                      >
                        Update Status
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur">
          <CardContent className="py-12">
            <div className="text-center">
              <Package className="w-12 h-12 text-slate-600 mx-auto mb-3 opacity-50" />
              <h3 className="text-lg font-semibold text-white mb-2">No Active Deliveries</h3>
              <p className="text-slate-400">
                You don't have any active deliveries right now. Check back soon!
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
