import { z } from 'zod';
import { router, procedure } from '../trpc';
import {
  addresses,
  orders,
  orderItems,
  cartItems,
  products,
  productVariants,
  promoCodes,
  appliedPromoCodes,
  FULFILLMENT_TYPES
} from '../../../db/schema';
import { eq, and } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

// Input validation schemas
const addressSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  street1: z.string().min(1, 'Street address is required'),
  street2: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  zipCode: z.string().min(5, 'Valid zip code is required'),
  country: z.string().default('US'),
  phone: z.string().min(10, 'Valid phone number is required'),
  isDefault: z.boolean().optional().default(false)
});

const saveAddressSchema = z.object({
  addressId: z.string().uuid().optional(),
  ...addressSchema.shape
});

const createOrderSchema = z.object({
  fulfillmentType: z.enum(['shipping', 'pickup', 'delivery']),
  shippingAddressId: z.string().uuid().optional(),
  billingAddressId: z.string().uuid().optional(),
  paymentMethod: z.string().optional(),
  notes: z.string().optional()
});

const createPaymentIntentSchema = z.object({
  amount: z.number().min(1),
  currency: z.string().default('usd')
});

function ensureAuth(ctx: any) {
  if (!ctx.user?.id) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Must be logged in' });
  }
  return ctx.user.id;
}

export const checkoutRouter = router({
  // Get user's saved addresses
  getAddresses: procedure
    .query(async ({ ctx }) => {
      const userId = ensureAuth(ctx);

      const userAddresses = await ctx.db
        .select()
        .from(addresses)
        .where(eq(addresses.userId, userId))
        .orderBy(addresses.createdAt);

      return { addresses: userAddresses };
    }),

  // Save or update address
  saveAddress: procedure
    .input(saveAddressSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      // If addressId provided, update existing
      if (input.addressId) {
        const existing = await ctx.db
          .select()
          .from(addresses)
          .where(
            and(
              eq(addresses.id, input.addressId),
              eq(addresses.userId, userId)
            )
          )
          .limit(1);

        if (existing.length === 0) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Address not found'
          });
        }

        // If setting as default, unset others
        if (input.isDefault) {
          await ctx.db
            .update(addresses)
            .set({ isDefault: 0 })
            .where(eq(addresses.userId, userId));
        }

        const updated = await ctx.db
          .update(addresses)
          .set({
            firstName: input.firstName,
            lastName: input.lastName,
            street1: input.street1,
            street2: input.street2,
            city: input.city,
            state: input.state,
            zipCode: input.zipCode,
            country: input.country,
            phone: input.phone,
            isDefault: input.isDefault ? 1 : 0,
            updatedAt: new Date()
          })
          .where(eq(addresses.id, input.addressId))
          .returning();

        return { success: true, address: updated[0] };
      }

      // Create new address
      // If setting as default, unset others
      if (input.isDefault) {
        await ctx.db
          .update(addresses)
          .set({ isDefault: 0 })
          .where(eq(addresses.userId, userId));
      }

      const newAddress = await ctx.db
        .insert(addresses)
        .values({
          userId,
          type: 'shipping',
          firstName: input.firstName,
          lastName: input.lastName,
          street1: input.street1,
          street2: input.street2,
          city: input.city,
          state: input.state,
          zipCode: input.zipCode,
          country: input.country,
          phone: input.phone,
          isDefault: input.isDefault ? 1 : 0
        })
        .returning();

      return { success: true, address: newAddress[0] };
    }),

  // Create order from cart
  createOrder: procedure
    .input(createOrderSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      // Get user's cart items
      const cartItemsData = await ctx.db
        .select()
        .from(cartItems)
        .where(eq(cartItems.userId, userId))
        .innerJoin(products, eq(cartItems.productId, products.id))
        .leftJoin(productVariants, eq(cartItems.variantId, productVariants.id));

      if (cartItemsData.length === 0) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Cart is empty'
        });
      }

      // Verify addresses if shipping
      let shippingAddressId: string | undefined;
      if (input.fulfillmentType === FULFILLMENT_TYPES.SHIPPING && input.shippingAddressId) {
        const addressExists = await ctx.db
          .select()
          .from(addresses)
          .where(
            and(
              eq(addresses.id, input.shippingAddressId),
              eq(addresses.userId, userId)
            )
          )
          .limit(1);

        if (addressExists.length === 0) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Shipping address not found'
          });
        }
        shippingAddressId = input.shippingAddressId;
      }

      // Calculate totals
      let subtotal = 0;
      cartItemsData.forEach((row) => {
        const basePrice = row.products.isOnSale && row.products.salePrice
          ? parseFloat(row.products.salePrice)
          : parseFloat(row.products.price);
        const variantModifier = row.product_variants
          ? parseFloat(row.product_variants.priceModifier || '0')
          : 0;
        const itemPrice = basePrice + variantModifier;
        subtotal += itemPrice * row.cart_items.quantity;
      });

      // Get applied promo
      const appliedPromoResult = await ctx.db
        .select()
        .from(appliedPromoCodes)
        .where(eq(appliedPromoCodes.userId, userId))
        .leftJoin(promoCodes, eq(appliedPromoCodes.promoCodeId, promoCodes.id))
        .limit(1);

      let discount = 0;
      let discountCode = null;

      if (appliedPromoResult.length > 0 && appliedPromoResult[0].promo_codes) {
        const promo = appliedPromoResult[0].promo_codes;

        if (promo.discountType === 'percentage') {
          discount = (subtotal * parseFloat(promo.discountValue)) / 100;
        } else {
          discount = parseFloat(promo.discountValue);
        }

        discountCode = promo.code;
      }

      // Calculate tax
      const taxableAmount = subtotal - discount;
      const TAX_RATE = 0.0925;
      const tax = parseFloat((taxableAmount * TAX_RATE).toFixed(2));

      const total = parseFloat((taxableAmount + tax).toFixed(2));

      // Create order
      const newOrder = await ctx.db
        .insert(orders)
        .values({
          userId,
          status: 'pending',
          fulfillmentType: input.fulfillmentType,
          subtotal: subtotal.toString(),
          discount: discount.toString(),
          discountCode,
          tax: tax.toString(),
          total: total.toString(),
          shippingAddressId,
          paymentMethod: input.paymentMethod,
          notes: input.notes
        })
        .returning();

      const orderId = newOrder[0].id;

      // Create order items
      const orderItemsToInsert = cartItemsData.map((row) => {
        const basePrice = row.products.isOnSale && row.products.salePrice
          ? parseFloat(row.products.salePrice)
          : parseFloat(row.products.price);
        const variantModifier = row.product_variants
          ? parseFloat(row.product_variants.priceModifier || '0')
          : 0;
        const unitPrice = basePrice + variantModifier;
        const itemTotal = unitPrice * row.cart_items.quantity;

        return {
          orderId,
          productId: row.cart_items.productId,
          variantId: row.cart_items.variantId,
          quantity: row.cart_items.quantity,
          unitPrice: unitPrice.toString(),
          total: itemTotal.toString()
        };
      });

      await ctx.db.insert(orderItems).values(orderItemsToInsert);

      // Clear cart
      await ctx.db.delete(cartItems).where(eq(cartItems.userId, userId));

      // Clear applied promo
      await ctx.db.delete(appliedPromoCodes).where(eq(appliedPromoCodes.userId, userId));

      return {
        success: true,
        orderId,
        order: newOrder[0]
      };
    }),

  // Get order by ID
  getOrder: procedure
    .input(z.object({ orderId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      const order = await ctx.db
        .select()
        .from(orders)
        .where(
          and(
            eq(orders.id, input.orderId),
            eq(orders.userId, userId)
          )
        )
        .limit(1);

      if (order.length === 0) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Order not found'
        });
      }

      // Get order items with product details
      const items = await ctx.db
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, input.orderId))
        .innerJoin(products, eq(orderItems.productId, products.id))
        .leftJoin(productVariants, eq(orderItems.variantId, productVariants.id));

      const shippingAddress = order[0].shippingAddressId
        ? await ctx.db
            .select()
            .from(addresses)
            .where(eq(addresses.id, order[0].shippingAddressId))
            .limit(1)
        : null;

      return {
        order: order[0],
        items: items.map((row) => ({
          ...row.order_items,
          product: row.products,
          variant: row.product_variants
        })),
        shippingAddress: shippingAddress?.[0] || null
      };
    }),

  // Get user's orders
  getOrders: procedure
    .query(async ({ ctx }) => {
      const userId = ensureAuth(ctx);

      const userOrders = await ctx.db
        .select()
        .from(orders)
        .where(eq(orders.userId, userId))
        .orderBy(orders.createdAt);

      return { orders: userOrders };
    }),

  // Create payment intent (placeholder for Stripe integration)
  createPaymentIntent: procedure
    .input(createPaymentIntentSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      // This will be replaced with actual Stripe integration
      // For now, return a mock payment intent
      return {
        success: true,
        clientSecret: 'mock_secret_' + Math.random().toString(36).substr(2, 9),
        paymentIntentId: 'pi_' + Math.random().toString(36).substr(2, 9)
      };
    })
});
