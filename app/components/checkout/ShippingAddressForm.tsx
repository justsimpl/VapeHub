import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '~/components/ui/select';
import { Checkbox } from '~/components/ui/checkbox';
import { useState } from 'react';
import type { Address } from '~/db/schema/orders';

const addressSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  street1: z.string().min(1, 'Street address is required'),
  street2: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  zipCode: z.string().min(5, 'Valid zip code is required'),
  phone: z.string().min(10, 'Valid phone number is required'),
  isDefault: z.boolean().optional()
});

type AddressFormData = z.infer<typeof addressSchema>;

const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'
];

interface ShippingAddressFormProps {
  savedAddresses?: (Address & { createdAt: Date; updatedAt: Date })[];
  onSubmit: (data: AddressFormData) => Promise<void>;
  isLoading?: boolean;
}

export function ShippingAddressForm({
  savedAddresses = [],
  onSubmit,
  isLoading = false
}: ShippingAddressFormProps) {
  const [useNewAddress, setUseNewAddress] = useState(savedAddresses.length === 0);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    savedAddresses.find(a => a.isDefault === 1)?.id || null
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    control
  } = useForm<AddressFormData>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      street2: '',
      isDefault: false,
      state: ''
    }
  });

  const handleAddressSubmit = async (data: AddressFormData) => {
    await onSubmit(data);
    reset();
    setUseNewAddress(false);
  };

  const selectedAddress = savedAddresses.find(a => a.id === selectedAddressId);

  if (!useNewAddress && selectedAddress) {
    return (
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <h3 className="text-lg font-semibold mb-4">Shipping Address</h3>

        <div className="bg-slate-700/30 border border-slate-700/50 rounded-lg p-4 mb-4">
          <p className="font-semibold">
            {selectedAddress.firstName} {selectedAddress.lastName}
          </p>
          <p className="text-sm text-slate-400">
            {selectedAddress.street1}
            {selectedAddress.street2 && `, ${selectedAddress.street2}`}
          </p>
          <p className="text-sm text-slate-400">
            {selectedAddress.city}, {selectedAddress.state} {selectedAddress.zipCode}
          </p>
          <p className="text-sm text-slate-400">{selectedAddress.phone}</p>
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => setUseNewAddress(true)}
        >
          Use Different Address
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold mb-6">Shipping Address</h3>

      {savedAddresses.length > 0 && (
        <div className="mb-6 pb-6 border-b border-slate-700/50">
          <Label className="text-base font-semibold mb-3 block">Saved Addresses</Label>
          <div className="space-y-2">
            {savedAddresses.map(address => (
              <div
                key={address.id}
                className={`p-3 border rounded-lg cursor-pointer transition-all ${
                  selectedAddressId === address.id
                    ? 'bg-purple-600/20 border-purple-500'
                    : 'bg-slate-700/20 border-slate-700/50 hover:border-slate-600'
                }`}
                onClick={() => {
                  setSelectedAddressId(address.id);
                  setUseNewAddress(false);
                }}
              >
                <p className="font-semibold text-sm">
                  {address.firstName} {address.lastName}
                </p>
                <p className="text-xs text-slate-400">
                  {address.street1}, {address.city}, {address.state} {address.zipCode}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(handleAddressSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="firstName">First Name *</Label>
            <Input
              id="firstName"
              placeholder="John"
              {...register('firstName')}
              className={errors.firstName ? 'border-red-500' : ''}
            />
            {errors.firstName && (
              <p className="text-xs text-red-500 mt-1">{errors.firstName.message}</p>
            )}
          </div>
          <div>
            <Label htmlFor="lastName">Last Name *</Label>
            <Input
              id="lastName"
              placeholder="Doe"
              {...register('lastName')}
              className={errors.lastName ? 'border-red-500' : ''}
            />
            {errors.lastName && (
              <p className="text-xs text-red-500 mt-1">{errors.lastName.message}</p>
            )}
          </div>
        </div>

        <div>
          <Label htmlFor="street1">Street Address *</Label>
          <Input
            id="street1"
            placeholder="123 Main St"
            {...register('street1')}
            className={errors.street1 ? 'border-red-500' : ''}
          />
          {errors.street1 && (
            <p className="text-xs text-red-500 mt-1">{errors.street1.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="street2">Apartment, Suite, etc. (Optional)</Label>
          <Input
            id="street2"
            placeholder="Apt 101"
            {...register('street2')}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="city">City *</Label>
            <Input
              id="city"
              placeholder="Dallas"
              {...register('city')}
              className={errors.city ? 'border-red-500' : ''}
            />
            {errors.city && (
              <p className="text-xs text-red-500 mt-1">{errors.city.message}</p>
            )}
          </div>
          <div>
            <Label htmlFor="state">State *</Label>
            <Controller
              name="state"
              control={control}
              render={({ field }) => (
                <>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className={errors.state ? 'border-red-500' : ''}>
                      <SelectValue placeholder="Select state" />
                    </SelectTrigger>
                    <SelectContent>
                      {US_STATES.map(state => (
                        <SelectItem key={state} value={state}>{state}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.state && (
                    <p className="text-xs text-red-500 mt-1">{errors.state.message}</p>
                  )}
                </>
              )}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="zipCode">ZIP Code *</Label>
          <Input
            id="zipCode"
            placeholder="75201"
            {...register('zipCode')}
            className={errors.zipCode ? 'border-red-500' : ''}
          />
          {errors.zipCode && (
            <p className="text-xs text-red-500 mt-1">{errors.zipCode.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="phone">Phone Number *</Label>
          <Input
            id="phone"
            placeholder="(555) 123-4567"
            {...register('phone')}
            className={errors.phone ? 'border-red-500' : ''}
          />
          {errors.phone && (
            <p className="text-xs text-red-500 mt-1">{errors.phone.message}</p>
          )}
        </div>

        <div className="flex items-center gap-2 pt-2">
          <Checkbox id="isDefault" {...register('isDefault')} />
          <Label htmlFor="isDefault" className="cursor-pointer">
            Save as default address
          </Label>
        </div>

        <Button
          type="submit"
          className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
          disabled={isLoading}
        >
          {isLoading ? 'Saving...' : 'Save Address'}
        </Button>
      </form>
    </div>
  );
}
