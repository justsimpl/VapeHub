import { useState } from 'react';
import { Button } from '~/components/ui/button';
import { AlertCircle } from 'lucide-react';
import { useCart } from '~/utils/cart';

interface PaymentFormProps {
  orderId: string;
  amount: number;
  onSuccess: () => void;
  onError: (error: string) => void;
  isLoading?: boolean;
}

export function PaymentForm({
  orderId,
  amount,
  onSuccess,
  onError,
  isLoading = false
}: PaymentFormProps) {
  const cart = useCart();
  const [error, setError] = useState<string | null>(null);
  const [cardNumber, setCardNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [cvc, setCvc] = useState('');
  const [cardholderName, setCardholderName] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Basic validation
    if (!cardNumber || !expiryDate || !cvc || !cardholderName) {
      setError('Please fill in all card details');
      return;
    }

    if (cardNumber.replace(/\s/g, '').length < 13) {
      setError('Please enter a valid card number');
      return;
    }

    try {
      // In a real app, this would call Stripe to create a payment
      // For now, we'll simulate a successful payment
      await new Promise(resolve => setTimeout(resolve, 1500));
      onSuccess();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Payment failed';
      setError(message);
      onError(message);
    }
  };

  const handleTestPayment = async () => {
    setError(null);
    try {
      // Simulate a successful payment in test mode
      await new Promise(resolve => setTimeout(resolve, 1500));
      onSuccess();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Payment failed';
      setError(message);
      onError(message);
    }
  };

  const formatCardNumber = (value: string): string => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,19}/g);
    const match = (matches && matches[0]) || '';
    const parts: string[] = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    if (parts.length) {
      return parts.join(' ');
    } else {
      return value;
    }
  };

  const formatExpiryDate = (value: string): string => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    if (v.length >= 2) {
      return v.slice(0, 2) + '/' + v.slice(2, 4);
    }
    return v;
  };

  return (
    <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold mb-6">Payment Details</h3>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-6 flex gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-red-200 font-medium">Payment Error</p>
            <p className="text-sm text-red-300">{error}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Cardholder Name */}
        <div>
          <label className="block text-sm font-medium mb-2">Cardholder Name</label>
          <input
            type="text"
            value={cardholderName}
            onChange={(e) => setCardholderName(e.target.value)}
            placeholder="John Doe"
            className="w-full bg-slate-700/50 border border-slate-600/50 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/20"
          />
        </div>

        {/* Card Number */}
        <div>
          <label className="block text-sm font-medium mb-2">Card Number</label>
          <input
            type="text"
            value={cardNumber}
            onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
            placeholder="1234 5678 9012 3456"
            className="w-full bg-slate-700/50 border border-slate-600/50 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/20"
          />
        </div>

        {/* Expiry and CVC */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Expiry Date</label>
            <input
              type="text"
              value={expiryDate}
              onChange={(e) => setExpiryDate(formatExpiryDate(e.target.value))}
              placeholder="MM/YY"
              maxLength={5}
              className="w-full bg-slate-700/50 border border-slate-600/50 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/20"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">CVC</label>
            <input
              type="text"
              value={cvc}
              onChange={(e) => setCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="123"
              maxLength={4}
              className="w-full bg-slate-700/50 border border-slate-600/50 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/20"
            />
          </div>
        </div>

        {/* Order Total */}
        <div className="bg-slate-700/30 border border-slate-700/50 rounded-lg p-4 mt-6">
          <div className="flex justify-between items-center mb-3">
            <span className="text-slate-400">Amount to Pay</span>
            <span className="text-2xl font-bold text-cyan-400">${(amount / 100).toFixed(2)}</span>
          </div>
          <p className="text-xs text-slate-500">
            You authorize VapeHub to charge this amount to your card
          </p>
        </div>

        {/* Submit Buttons */}
        <div className="space-y-3">
          <Button
            type="submit"
            className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 h-11 font-semibold"
            disabled={isLoading}
          >
            {isLoading ? 'Processing...' : `Pay $${(amount / 100).toFixed(2)}`}
          </Button>

          <Button
            type="button"
            onClick={handleTestPayment}
            className="w-full bg-slate-700/50 hover:bg-slate-700 border border-slate-600/50 h-10 font-semibold text-sm"
            disabled={isLoading}
          >
            {isLoading ? 'Processing...' : 'Place Order (Test Mode)'}
          </Button>
        </div>

        <p className="text-xs text-slate-500 text-center">
          Secure payment powered by Stripe
        </p>
      </form>
    </div>
  );
}
