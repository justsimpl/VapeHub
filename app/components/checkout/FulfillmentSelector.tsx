import { Truck, MapPin, Bike } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '~/components/ui/radio-group';
import { Label } from '~/components/ui/label';

interface FulfillmentSelectorProps {
  selected: 'shipping' | 'pickup' | 'delivery';
  onChange: (value: 'shipping' | 'pickup' | 'delivery') => void;
}

export function FulfillmentSelector({ selected, onChange }: FulfillmentSelectorProps) {
  const fulfillmentOptions = [
    {
      id: 'shipping',
      label: 'Shipping',
      description: 'USPS, UPS, or FedEx',
      icon: Truck,
      estimatedTime: '3-7 business days',
      cost: 'Calculated at checkout'
    },
    {
      id: 'pickup',
      label: 'Free Store Pickup',
      description: 'Dallas location - Available 24/7',
      icon: MapPin,
      estimatedTime: 'Ready in 2 hours',
      cost: 'Free'
    },
    {
      id: 'delivery',
      label: 'Same-Day Local Delivery',
      description: 'Uber, Lyft, DoorDash in Dallas area',
      icon: Bike,
      estimatedTime: '30 mins - 2 hours',
      cost: 'Varies by service'
    }
  ];

  return (
    <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold mb-6">Fulfillment Method</h3>

      <RadioGroup value={selected} onValueChange={(value: any) => onChange(value)}>
        <div className="space-y-4">
          {fulfillmentOptions.map((option) => {
            const Icon = option.icon;
            const isSelected = selected === option.id;

            return (
              <div key={option.id}>
                <div className={`
                  border rounded-xl p-4 cursor-pointer transition-all
                  ${isSelected
                    ? 'bg-purple-600/20 border-purple-500 border-2'
                    : 'bg-slate-800/30 border-slate-700/50 hover:border-slate-600'
                  }
                `}>
                  <div className="flex items-start gap-4">
                    <RadioGroupItem value={option.id} id={option.id} className="mt-1" />

                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Icon className="w-5 h-5 text-cyan-400" />
                        <Label htmlFor={option.id} className="font-semibold cursor-pointer">
                          {option.label}
                        </Label>
                      </div>
                      <p className="text-sm text-slate-400 mb-2">{option.description}</p>

                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div>
                          <p className="text-slate-500">Estimated Time</p>
                          <p className="text-slate-300 font-medium">{option.estimatedTime}</p>
                        </div>
                        <div>
                          <p className="text-slate-500">Cost</p>
                          <p className="text-slate-300 font-medium">{option.cost}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </RadioGroup>
    </div>
  );
}
