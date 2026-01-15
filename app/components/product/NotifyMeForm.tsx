import { useState } from 'react';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { Bell } from 'lucide-react';
import { trpc } from '~/utils/trpc';

interface NotifyMeFormProps {
  productId: string;
  variantId?: string;
}

export function NotifyMeForm({ productId, variantId }: NotifyMeFormProps) {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const subscribeToNotification = trpc.product.subscribeToStockNotification.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      setEmail('');
      setTimeout(() => setSubmitted(false), 3000);
    }
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsSubmitting(true);
    try {
      await subscribeToNotification.mutateAsync({
        email,
        productId,
        variantId
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="p-3 bg-emerald-900/20 border border-emerald-700/30 rounded-lg text-emerald-200 text-sm">
        ✓ We'll notify you when this item is back in stock
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label className="text-sm font-semibold flex items-center gap-2">
        <Bell className="h-4 w-4" />
        Notify Me When Back in Stock
      </label>
      <div className="flex gap-2">
        <Input
          type="email"
          placeholder="your@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={isSubmitting}
          required
          className="flex-1"
        />
        <Button
          type="submit"
          disabled={isSubmitting || !email}
          variant="outline"
          className="whitespace-nowrap"
        >
          {isSubmitting ? 'Subscribing...' : 'Subscribe'}
        </Button>
      </div>
    </form>
  );
}
