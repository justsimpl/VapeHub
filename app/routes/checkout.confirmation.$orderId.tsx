import type { MetaFunction } from 'react-router';
import { useNavigate } from 'react-router';
import { useEffect } from 'react';
import type { Route } from './+types/checkout.confirmation.$orderId';
import { useAuth } from '~/utils/auth';
import { trpc } from '~/utils/trpc';
import { OrderConfirmation } from '~/components/checkout/OrderConfirmation';
import { useToast } from '~/hooks/use-toast';

export const meta: MetaFunction = () => {
  return [
    { title: 'Order Confirmation - VapeHub' },
    { name: 'description', content: 'Your order has been confirmed' },
  ];
};

export default function OrderConfirmationPage({
  params
}: Route.ComponentProps) {
  const auth = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const orderId = params.orderId;

  // Redirect if not authenticated
  useEffect(() => {
    if (auth.isLoaded && !auth.isSignedIn) {
      navigate('/login');
    }
  }, [auth.isLoaded, auth.isSignedIn, navigate]);

  // Fetch order details
  const { data: orderData, isLoading, error } = trpc.checkout.getOrder.useQuery(
    { orderId },
    { enabled: !!orderId && auth.isSignedIn }
  );

  // Show error if order not found
  useEffect(() => {
    if (error) {
      toast({
        title: 'Error',
        description: 'Order not found',
        variant: 'destructive'
      });
      navigate('/dashboard');
    }
  }, [error, navigate, toast]);

  if (!auth.isLoaded || !auth.isSignedIn) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-400">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (!orderData || !orderData.order) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-400">Order not found</p>
        </div>
      </div>
    );
  }

  // Convert string dates to Date objects
  const order = {
    ...orderData.order,
    createdAt: typeof orderData.order.createdAt === 'string' ? new Date(orderData.order.createdAt) : orderData.order.createdAt,
    updatedAt: typeof orderData.order.updatedAt === 'string' ? new Date(orderData.order.updatedAt) : orderData.order.updatedAt,
    estimatedDeliveryDate: orderData.order.estimatedDeliveryDate
      ? (typeof orderData.order.estimatedDeliveryDate === 'string'
        ? new Date(orderData.order.estimatedDeliveryDate)
        : orderData.order.estimatedDeliveryDate)
      : null
  };

  const items = orderData.items.map((item: any) => ({
    ...item,
    createdAt: typeof item.createdAt === 'string' ? new Date(item.createdAt) : item.createdAt,
    product: {
      ...item.product,
      createdAt: typeof item.product.createdAt === 'string' ? new Date(item.product.createdAt) : item.product.createdAt,
      updatedAt: typeof item.product.updatedAt === 'string' ? new Date(item.product.updatedAt) : item.product.updatedAt
    }
  }));

  return (
    <OrderConfirmation
      order={order}
      items={items}
    />
  );
}
