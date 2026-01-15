import { Badge } from '~/components/ui/badge';
import { cn } from '~/lib/utils';

interface DeliveryStatusBadgeProps {
  status: 'pending' | 'accepted' | 'pickup' | 'in_transit' | 'delivered' | 'cancelled';
  className?: string;
}

export function DeliveryStatusBadge({ status, className }: DeliveryStatusBadgeProps) {
  const statusConfig = {
    pending: {
      label: 'Pending',
      className: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30 hover:bg-yellow-500/30',
    },
    accepted: {
      label: 'Accepted',
      className: 'bg-blue-500/20 text-blue-300 border-blue-500/30 hover:bg-blue-500/30',
    },
    pickup: {
      label: 'Picking Up',
      className: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30 hover:bg-cyan-500/30',
    },
    in_transit: {
      label: 'In Transit',
      className: 'bg-orange-500/20 text-orange-300 border-orange-500/30 hover:bg-orange-500/30',
    },
    delivered: {
      label: 'Delivered',
      className: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/30',
    },
    cancelled: {
      label: 'Cancelled',
      className: 'bg-red-500/20 text-red-300 border-red-500/30 hover:bg-red-500/30',
    },
  };

  const config = statusConfig[status];

  return (
    <Badge variant="outline" className={cn(config.className, className)}>
      {config.label}
    </Badge>
  );
}
