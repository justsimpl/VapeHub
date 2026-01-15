import type { Route } from './+types/delivery.active.$deliveryId';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { DeliveryStatusBadge } from '~/components/delivery/DeliveryStatusBadge';
import { Button } from '~/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card';
import { Textarea } from '~/components/ui/textarea';
import { MapPin, Check, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { trpc } from '~/utils/trpc';
import { useToast } from '~/hooks/use-toast';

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

const statusFlow = [
  { status: 'pending' as const, label: 'Pending', icon: '⏳' },
  { status: 'accepted' as const, label: 'Accepted', icon: '✓' },
  { status: 'pickup' as const, label: 'Picking Up', icon: '📦' },
  { status: 'in_transit' as const, label: 'In Transit', icon: '🚗' },
  { status: 'delivered' as const, label: 'Delivered', icon: '✅' },
];

export default function DeliveryDetail({ loaderData }: Route.ComponentProps) {
  const { delivery } = loaderData;
  const { toast } = useToast();
  const [notes, setNotes] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<'pending' | 'accepted' | 'pickup' | 'in_transit' | 'delivered'>(
    delivery.status as any
  );
  const [isUpdating, setIsUpdating] = useState(false);

  const updateStatusMutation = trpc.deliveryPartner.updateDeliveryStatus.useMutation({
    onSuccess: () => {
      toast({ title: 'Status updated successfully' });
      setNotes('');
    },
    onError: (error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const handleStatusUpdate = async () => {
    if (selectedStatus === delivery.status) {
      toast({ title: 'No changes', description: 'Please select a different status', variant: 'destructive' });
      return;
    }

    setIsUpdating(true);
    try {
      await updateStatusMutation.mutateAsync({
        assignmentId: delivery.id,
        status: selectedStatus,
        notes: notes || undefined,
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const currentStatusIndex = statusFlow.findIndex((s) => s.status === delivery.status);
  const nextStatuses = statusFlow.slice(currentStatusIndex + 1);

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Update Delivery Status</h1>
        <p className="text-slate-400">Order {delivery.orderId?.substring(0, 8)}...</p>
      </div>

      {/* Current Status Timeline */}
      <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur">
        <CardHeader>
          <CardTitle className="text-white">Delivery Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {statusFlow.map((step, idx) => {
              const isPast = idx < currentStatusIndex;
              const isCurrent = idx === currentStatusIndex;
              const isFuture = idx > currentStatusIndex;

              return (
                <div key={step.status} className="flex items-center gap-4">
                  <div
                    className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold transition-all ${
                      isPast
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50'
                        : isCurrent
                          ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/50 ring-2 ring-cyan-500/30'
                          : 'bg-slate-700 text-slate-500 border border-slate-600'
                    }`}
                  >
                    {step.icon}
                  </div>

                  <div className="flex-1">
                    <p
                      className={`font-medium ${
                        isCurrent ? 'text-white' : isPast ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {step.label}
                    </p>
                    <p className="text-xs text-slate-500">
                      {isPast ? 'Completed' : isCurrent ? 'Current step' : 'Pending'}
                    </p>
                  </div>

                  {!isFuture && idx < statusFlow.length - 1 && (
                    <ArrowRight className={`w-5 h-5 ${isPast || isCurrent ? 'text-slate-600' : 'text-slate-700'}`} />
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Location Details */}
      <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            Route Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-xs text-slate-400 mb-2">PICKUP LOCATION</p>
              <div className="space-y-1">
                <p className="text-sm text-white">{delivery.pickupAddress || 'VapeHub Store'}</p>
                <p className="text-xs text-slate-500">
                  {delivery.pickupLat?.toFixed(4)}, {delivery.pickupLng?.toFixed(4)}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs text-slate-400 mb-2">DELIVERY LOCATION</p>
              <div className="space-y-1">
                <p className="text-sm text-white">{delivery.dropoffAddress || 'Customer Address'}</p>
                <p className="text-xs text-slate-500">
                  {delivery.dropoffLat?.toFixed(4)}, {delivery.dropoffLng?.toFixed(4)}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Status Update Form */}
      <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur">
        <CardHeader>
          <CardTitle className="text-white">Update Status</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Current Status */}
          <div>
            <p className="text-sm text-slate-400 mb-3">Current Status</p>
            <DeliveryStatusBadge status={delivery.status} />
          </div>

          {/* Next Status Options */}
          {nextStatuses.length > 0 ? (
            <div>
              <p className="text-sm text-slate-400 mb-3">Select Next Status</p>
              <div className="space-y-2">
                {nextStatuses.map((step) => (
                  <label key={step.status} className="flex items-center p-3 rounded-lg border border-slate-700 hover:border-cyan-500/50 cursor-pointer transition-colors">
                    <input
                      type="radio"
                      name="status"
                      value={step.status}
                      checked={selectedStatus === step.status}
                      onChange={(e) => setSelectedStatus(e.target.value as any)}
                      className="w-4 h-4 mr-3"
                    />
                    <div className="flex-1">
                      <p className="font-medium text-white">{step.label}</p>
                      <p className="text-xs text-slate-500">Mark delivery as {step.label.toLowerCase()}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-4">
              <p className="text-emerald-400 text-sm font-medium">✓ Delivery completed!</p>
              <p className="text-emerald-400/70 text-xs mt-1">This delivery has been marked as delivered</p>
            </div>
          )}

          {/* Notes */}
          <div>
            <p className="text-sm text-slate-400 mb-3">Optional Notes</p>
            <Textarea
              placeholder="Add delivery notes (e.g., 'Left at front door', 'Handed to customer', etc.)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="bg-slate-700 border-slate-600 text-white placeholder-slate-500"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              onClick={handleStatusUpdate}
              disabled={isUpdating || selectedStatus === delivery.status}
              className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white"
            >
              <Check className="w-4 h-4 mr-2" />
              {isUpdating ? 'Updating...' : 'Update Status'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
