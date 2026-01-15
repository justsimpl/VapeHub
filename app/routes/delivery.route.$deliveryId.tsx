import type { Route } from './+types/delivery.route.$deliveryId';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { Suspense, lazy } from 'react';
import { Card, CardContent } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { MapPin, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router';

// Lazy load the map component for SSR safety
const DeliveryMap = lazy(() =>
  import('~/components/delivery/DeliveryMap.client').then(m => ({
    default: m.DeliveryMap
  }))
);

export async function loader({ request, params }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { deliveryId } = params;

  try {
    const delivery = await caller.deliveryPartner.getDeliveryRoute({ assignmentId: deliveryId });
    return { delivery };
  } catch (error) {
    return redirect('/delivery/active');
  }
}

export default function DeliveryRoute({ loaderData }: Route.ComponentProps) {
  const { delivery } = loaderData;
  const navigate = useNavigate();

  return (
    <div className="h-screen flex flex-col gap-4 p-6">
      {/* Header with Back Button */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Delivery Route</h1>
          <p className="text-sm text-slate-400">Order {delivery.orderId?.substring(0, 8)}...</p>
        </div>
        <Button
          variant="outline"
          onClick={() => navigate('/delivery/active')}
          className="bg-slate-800 hover:bg-slate-700 border-slate-700"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Deliveries
        </Button>
      </div>

      {/* Map Container */}
      <div className="flex-1 rounded-lg overflow-hidden">
        <Suspense
          fallback={
            <Card className="w-full h-full bg-slate-800/50 border-slate-700/50 backdrop-blur flex items-center justify-center">
              <CardContent className="text-center">
                <MapPin className="w-12 h-12 text-slate-600 mx-auto mb-3 opacity-50" />
                <p className="text-slate-400">Loading map...</p>
              </CardContent>
            </Card>
          }
        >
          <DeliveryMap
            pickupLat={delivery.pickupLat}
            pickupLng={delivery.pickupLng}
            pickupAddress={delivery.pickupAddress}
            dropoffLat={delivery.dropoffLat}
            dropoffLng={delivery.dropoffLng}
            dropoffAddress={delivery.dropoffAddress}
            currentLat={delivery.currentLat}
            currentLng={delivery.currentLng}
            estimatedDuration={delivery.estimatedDuration}
          />
        </Suspense>
      </div>

      {/* Delivery Info Footer */}
      <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <p className="text-xs text-slate-400 mb-2">Status</p>
              <p className="text-sm font-semibold text-cyan-400 capitalize">{delivery.status}</p>
            </div>

            <div>
              <p className="text-xs text-slate-400 mb-2">Distance</p>
              <p className="text-sm font-semibold text-white">{delivery.estimatedDistance.toFixed(1)} mi</p>
            </div>

            <div>
              <p className="text-xs text-slate-400 mb-2">Est. Time</p>
              <p className="text-sm font-semibold text-white">{delivery.estimatedDuration || '~'} min</p>
            </div>

            <div>
              <Button
                onClick={() => navigate(`/delivery/active/${delivery.id}`)}
                className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white"
              >
                Update Status
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
