import type { MetaFunction } from 'react-router';
import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router';
import { Button } from '~/components/ui/button';
import { ChevronLeft, Zap } from 'lucide-react';
import type { Route } from './+types/checkout';
import { useAuth } from '~/utils/auth';
import { useCart } from '~/utils/cart';
import { CheckoutSteps } from '~/components/checkout/CheckoutSteps';
import { CartReview } from '~/components/checkout/CartReview';
import { FulfillmentSelector } from '~/components/checkout/FulfillmentSelector';
import { ShippingAddressForm } from '~/components/checkout/ShippingAddressForm';
import { OrderReview } from '~/components/checkout/OrderReview';
import { PaymentForm } from '~/components/checkout/PaymentForm';
import { trpc } from '~/utils/trpc';
import { useToast } from '~/hooks/use-toast';
import type { Address } from '~/db/schema/orders';

export const meta: MetaFunction = () => {
  return [
    { title: 'Checkout - VapeHub' },
    { name: 'description', content: 'Complete your purchase' },
  ];
};

const STEPS = ['Cart Review', 'Fulfillment & Address', 'Order Review', 'Payment'];

export default function CheckoutPage({ }: Route.ComponentProps) {
  const auth = useAuth();
  const cart = useCart();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);

  // State for checkout data
  const [fulfillmentType, setFulfillmentType] = useState<'shipping' | 'pickup' | 'delivery'>('shipping');
  const [selectedAddressId, setSelectedAddressId] = useState<string | undefined>(undefined);
  const [shippingAddress, setShippingAddress] = useState<Address | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Load saved addresses
  const { data: addressesData, isLoading: addressesLoading } = trpc.checkout.getAddresses.useQuery();
  const savedAddresses = addressesData?.addresses || [];

  // Mutations - must be at component level, not inside handlers
  const saveAddressMutation = trpc.checkout.saveAddress.useMutation();
  const createOrderMutation = trpc.checkout.createOrder.useMutation();

  // Redirect if not authenticated
  useEffect(() => {
    if (auth.isLoaded && !auth.isSignedIn) {
      navigate('/login');
    }
  }, [auth.isLoaded, auth.isSignedIn, navigate]);

  // Redirect if cart is empty
  useEffect(() => {
    if (auth.isLoaded && cart && cart.items && cart.items.length === 0) {
      navigate('/cart');
    }
  }, [auth.isLoaded, navigate]);

  if (!auth.isLoaded || !auth.isSignedIn || !cart.items || cart.items.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  // Handle address selection
  const handleSelectAddress = (addressId: string) => {
    setSelectedAddressId(addressId);
    const selected = savedAddresses.find(a => a.id === addressId);
    if (selected) {
      // Cast string dates to Date objects
      setShippingAddress({
        ...selected,
        createdAt: typeof selected.createdAt === 'string' ? new Date(selected.createdAt) : selected.createdAt,
        updatedAt: typeof selected.updatedAt === 'string' ? new Date(selected.updatedAt) : selected.updatedAt
      } as Address);
    }
  };

  // Handle address save
  const handleAddressSubmit = async (data: any) => {
    setIsLoading(true);
    try {
      const result = await saveAddressMutation.mutateAsync({
        ...data,
        isDefault: data.isDefault || false
      });

      const addressWithDates = {
        ...result.address,
        createdAt: typeof result.address.createdAt === 'string' ? new Date(result.address.createdAt) : result.address.createdAt,
        updatedAt: typeof result.address.updatedAt === 'string' ? new Date(result.address.updatedAt) : result.address.updatedAt
      } as Address;

      setShippingAddress(addressWithDates);
      setSelectedAddressId(result.address.id);
      toast({
        title: 'Address saved',
        description: 'Your shipping address has been saved successfully'
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save address';
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle order creation
  const handleCreateOrder = async () => {
    setIsLoading(true);
    try {
      const result = await createOrderMutation.mutateAsync({
        fulfillmentType,
        shippingAddressId: fulfillmentType === 'shipping' ? selectedAddressId : undefined,
        paymentMethod: 'card'
      });

      setOrderId(result.orderId);
      setCurrentStep(4);
      toast({
        title: 'Order created',
        description: 'Your order has been created. Please complete payment to confirm.'
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create order';
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle payment success
  const handlePaymentSuccess = () => {
    if (orderId) {
      navigate(`/checkout/confirmation/${orderId}`);
    }
  };

  // Step 1: Cart Review
  if (currentStep === 1) {
    return (
      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between h-16">
              <Link to="/" className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold">VapeHub</span>
              </Link>

              <Link to="/cart">
                <Button variant="ghost" size="sm">
                  <ChevronLeft className="w-4 h-4 mr-2" />
                  Back to Cart
                </Button>
              </Link>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="container mx-auto px-4 py-12">
          <CheckoutSteps currentStep={currentStep} steps={STEPS} />

          <div className="max-w-2xl mx-auto">
            <CartReview />

            <div className="flex gap-3 mt-8">
              <Link to="/cart" className="flex-1">
                <Button variant="outline" className="w-full border-slate-600 hover:bg-slate-700/50">
                  Back
                </Button>
              </Link>
              <Button
                onClick={() => setCurrentStep(2)}
                className="flex-1 bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
              >
                Continue
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Step 2: Fulfillment & Address
  if (currentStep === 2) {
    return (
      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between h-16">
              <Link to="/" className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold">VapeHub</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="container mx-auto px-4 py-12">
          <CheckoutSteps currentStep={currentStep} steps={STEPS} />

          <div className="max-w-2xl mx-auto space-y-8">
            <FulfillmentSelector
              selected={fulfillmentType}
              onChange={(value) => {
                setFulfillmentType(value);
                if (value !== 'shipping') {
                  setSelectedAddressId(undefined);
                }
              }}
            />

            {fulfillmentType === 'shipping' && (
              <ShippingAddressForm
                savedAddresses={savedAddresses.map(a => ({
                  ...a,
                  createdAt: typeof a.createdAt === 'string' ? new Date(a.createdAt) : a.createdAt,
                  updatedAt: typeof a.updatedAt === 'string' ? new Date(a.updatedAt) : a.updatedAt
                }))}
                onSubmit={handleAddressSubmit}
                isLoading={isLoading || addressesLoading}
              />
            )}

            <div className="flex gap-3">
              <Button
                onClick={() => setCurrentStep(1)}
                variant="outline"
                className="flex-1 border-slate-600 hover:bg-slate-700/50"
              >
                Back
              </Button>
              <Button
                onClick={() => {
                  if (fulfillmentType === 'shipping' && !selectedAddressId) {
                    toast({
                      title: 'Address required',
                      description: 'Please select or add a shipping address',
                      variant: 'destructive'
                    });
                    return;
                  }
                  setCurrentStep(3);
                }}
                className="flex-1 bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
              >
                Continue
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Step 3: Order Review
  if (currentStep === 3) {
    return (
      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between h-16">
              <Link to="/" className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold">VapeHub</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="container mx-auto px-4 py-12">
          <CheckoutSteps currentStep={currentStep} steps={STEPS} />

          <div className="max-w-2xl mx-auto">
            <OrderReview
              fulfillmentType={fulfillmentType}
              shippingAddress={shippingAddress}
              onEdit={setCurrentStep}
            />

            <div className="flex gap-3 mt-8">
              <Button
                onClick={() => setCurrentStep(2)}
                variant="outline"
                className="flex-1 border-slate-600 hover:bg-slate-700/50"
              >
                Back
              </Button>
              <Button
                onClick={handleCreateOrder}
                disabled={isLoading}
                className="flex-1 bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
              >
                {isLoading ? 'Processing...' : 'Proceed to Payment'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Step 4: Payment
  if (currentStep === 4 && orderId && cart.totals) {
    const amountCents = Math.round(cart.totals.total * 100);

    return (
      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between h-16">
              <Link to="/" className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold">VapeHub</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="container mx-auto px-4 py-12">
          <CheckoutSteps currentStep={currentStep} steps={STEPS} />

          <div className="max-w-2xl mx-auto">
            <PaymentForm
              orderId={orderId}
              amount={amountCents}
              onSuccess={handlePaymentSuccess}
              onError={(error) => {
                toast({
                  title: 'Payment failed',
                  description: error,
                  variant: 'destructive'
                });
              }}
              isLoading={isLoading}
            />
          </div>
        </div>
      </div>
    );
  }

  return null;
}
