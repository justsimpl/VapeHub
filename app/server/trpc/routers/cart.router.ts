import { z } from 'zod';
import { router, procedure } from '../trpc';
import {
  cartItems,
  savedForLater,
  promoCodes,
  appliedPromoCodes,
  products,
  productVariants
} from '../../../db/schema';
import { eq, and } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

// Input schemas
const cartItemSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().optional(),
  quantity: z.number().int().min(1)
});

const updateQuantitySchema = z.object({
  cartItemId: z.string().uuid(),
  quantity: z.number().int().min(1)
});

const cartItemIdSchema = z.object({
  cartItemId: z.string().uuid()
});

const promoCodeSchema = z.object({
  code: z.string().min(1).max(50)
});

const moveToCartSchema = z.object({
  savedForLaterId: z.string().uuid(),
  quantity: z.number().int().min(1).optional().default(1)
});

function ensureAuth(ctx: any) {
  if (!ctx.user?.id) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Must be logged in' });
  }
  return ctx.user.id;
}

export const cartRouter = router({
  // Get user's cart with product details
  getCart: procedure
    .query(async ({ ctx }) => {
      const userId = ensureAuth(ctx);

      const items = await ctx.db
        .select()
        .from(cartItems)
        .where(eq(cartItems.userId, userId))
        .innerJoin(products, eq(cartItems.productId, products.id))
        .leftJoin(productVariants, eq(cartItems.variantId, productVariants.id));

      // Get applied promo code if any
      const appliedPromoResult = await ctx.db
        .select()
        .from(appliedPromoCodes)
        .where(eq(appliedPromoCodes.userId, userId))
        .leftJoin(promoCodes, eq(appliedPromoCodes.promoCodeId, promoCodes.id))
        .limit(1);

      return {
        items: items.map((row) => ({
          ...row.cart_items,
          product: row.products,
          variant: row.product_variants
        })),
        appliedPromo: appliedPromoResult[0]?.promo_codes || null
      };
    }),

  // Add item to cart or update quantity if exists
  addToCart: procedure
    .input(cartItemSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      // Verify product exists
      const product = await ctx.db
        .select()
        .from(products)
        .where(eq(products.id, input.productId))
        .limit(1);

      if (product.length === 0) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Product not found' });
      }

      // If variant specified, verify it exists and has stock
      if (input.variantId) {
        const variant = await ctx.db
          .select()
          .from(productVariants)
          .where(eq(productVariants.id, input.variantId))
          .limit(1);

        if (variant.length === 0) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Variant not found' });
        }

        if (!variant[0].isAvailable || variant[0].inventory < input.quantity) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: `Only ${variant[0].inventory} items available`
          });
        }
      } else if (product[0].inventory < input.quantity) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Only ${product[0].inventory} items available`
        });
      }

      // Check if item already in cart
      const existingItem = await ctx.db
        .select()
        .from(cartItems)
        .where(
          and(
            eq(cartItems.userId, userId),
            eq(cartItems.productId, input.productId),
            input.variantId ? eq(cartItems.variantId, input.variantId) : and()
          )
        )
        .limit(1);

      if (existingItem.length > 0) {
        // Update quantity
        await ctx.db
          .update(cartItems)
          .set({ quantity: existingItem[0].quantity + input.quantity, updatedAt: new Date() })
          .where(eq(cartItems.id, existingItem[0].id));

        return { success: true, message: 'Cart updated' };
      } else {
        // Add new item
        await ctx.db.insert(cartItems).values({
          userId,
          productId: input.productId,
          variantId: input.variantId,
          quantity: input.quantity
        });

        return { success: true, message: 'Item added to cart' };
      }
    }),

  // Update quantity of cart item
  updateQuantity: procedure
    .input(updateQuantitySchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      // Verify item belongs to user
      const item = await ctx.db
        .select()
        .from(cartItems)
        .where(eq(cartItems.id, input.cartItemId))
        .limit(1);

      if (item.length === 0) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Cart item not found' });
      }

      if (item[0].userId !== userId) {
        throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Not your cart item' });
      }

      // Check inventory
      let inventory = 0;
      if (item[0].variantId) {
        const variant = await ctx.db
          .select()
          .from(productVariants)
          .where(eq(productVariants.id, item[0].variantId))
          .limit(1);
        inventory = variant[0]?.inventory || 0;
      } else {
        const prod = await ctx.db
          .select()
          .from(products)
          .where(eq(products.id, item[0].productId))
          .limit(1);
        inventory = prod[0]?.inventory || 0;
      }

      if (inventory < input.quantity) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Only ${inventory} items available`
        });
      }

      await ctx.db
        .update(cartItems)
        .set({ quantity: input.quantity, updatedAt: new Date() })
        .where(eq(cartItems.id, input.cartItemId));

      return { success: true, message: 'Quantity updated' };
    }),

  // Remove item from cart
  removeItem: procedure
    .input(cartItemIdSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      // Verify item belongs to user
      const item = await ctx.db
        .select()
        .from(cartItems)
        .where(eq(cartItems.id, input.cartItemId))
        .limit(1);

      if (item.length === 0 || item[0].userId !== userId) {
        throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Not your cart item' });
      }

      await ctx.db.delete(cartItems).where(eq(cartItems.id, input.cartItemId));

      return { success: true, message: 'Item removed from cart' };
    }),

  // Clear entire cart
  clearCart: procedure
    .mutation(async ({ ctx }) => {
      const userId = ensureAuth(ctx);

      await ctx.db.delete(cartItems).where(eq(cartItems.userId, userId));

      return { success: true, message: 'Cart cleared' };
    }),

  // Move item to saved for later
  saveForLater: procedure
    .input(cartItemIdSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      // Get and verify item
      const item = await ctx.db
        .select()
        .from(cartItems)
        .where(eq(cartItems.id, input.cartItemId))
        .limit(1);

      if (item.length === 0 || item[0].userId !== userId) {
        throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Not your cart item' });
      }

      // Add to saved for later
      await ctx.db.insert(savedForLater).values({
        userId,
        productId: item[0].productId,
        variantId: item[0].variantId
      });

      // Remove from cart
      await ctx.db.delete(cartItems).where(eq(cartItems.id, input.cartItemId));

      return { success: true, message: 'Item saved for later' };
    }),

  // Get saved for later items
  getSavedItems: procedure
    .query(async ({ ctx }) => {
      const userId = ensureAuth(ctx);

      const items = await ctx.db
        .select()
        .from(savedForLater)
        .where(eq(savedForLater.userId, userId))
        .innerJoin(products, eq(savedForLater.productId, products.id))
        .leftJoin(productVariants, eq(savedForLater.variantId, productVariants.id));

      return {
        items: items.map((row) => ({
          ...row.saved_for_later,
          product: row.products,
          variant: row.product_variants
        }))
      };
    }),

  // Move saved item back to cart
  moveToCart: procedure
    .input(moveToCartSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      // Get saved item
      const savedItem = await ctx.db
        .select()
        .from(savedForLater)
        .where(eq(savedForLater.id, input.savedForLaterId))
        .innerJoin(products, eq(savedForLater.productId, products.id))
        .leftJoin(productVariants, eq(savedForLater.variantId, productVariants.id))
        .limit(1);

      if (savedItem.length === 0 || savedItem[0].saved_for_later.userId !== userId) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Saved item not found' });
      }

      // Verify stock
      const inventory = savedItem[0].product_variants?.inventory || savedItem[0].products?.inventory || 0;
      if (inventory < input.quantity) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Only ${inventory} items available`
        });
      }

      // Check if already in cart
      const existingItem = await ctx.db
        .select()
        .from(cartItems)
        .where(
          and(
            eq(cartItems.userId, userId),
            eq(cartItems.productId, savedItem[0].saved_for_later.productId),
            savedItem[0].saved_for_later.variantId
              ? eq(cartItems.variantId, savedItem[0].saved_for_later.variantId)
              : and()
          )
        )
        .limit(1);

      if (existingItem.length > 0) {
        await ctx.db
          .update(cartItems)
          .set({ quantity: existingItem[0].quantity + input.quantity, updatedAt: new Date() })
          .where(eq(cartItems.id, existingItem[0].id));
      } else {
        await ctx.db.insert(cartItems).values({
          userId,
          productId: savedItem[0].saved_for_later.productId,
          variantId: savedItem[0].saved_for_later.variantId,
          quantity: input.quantity
        });
      }

      // Remove from saved
      await ctx.db.delete(savedForLater).where(eq(savedForLater.id, input.savedForLaterId));

      return { success: true, message: 'Item moved to cart' };
    }),

  // Apply promo code to cart
  applyPromoCode: procedure
    .input(promoCodeSchema)
    .mutation(async ({ ctx, input }) => {
      const userId = ensureAuth(ctx);

      // Find promo code
      const promo = await ctx.db
        .select()
        .from(promoCodes)
        .where(eq(promoCodes.code, input.code.toUpperCase()))
        .limit(1);

      if (promo.length === 0) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Promo code not found' });
      }

      if (!promo[0].isActive) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Promo code is inactive' });
      }

      if (promo[0].expiresAt && new Date() > promo[0].expiresAt) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Promo code has expired' });
      }

      if (promo[0].maxUses && promo[0].usedCount >= promo[0].maxUses) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Promo code usage limit exceeded' });
      }

      // Check if user already applied a promo
      const existingApplied = await ctx.db
        .select()
        .from(appliedPromoCodes)
        .where(eq(appliedPromoCodes.userId, userId))
        .limit(1);

      if (existingApplied.length > 0) {
        // Remove old promo
        await ctx.db.delete(appliedPromoCodes).where(eq(appliedPromoCodes.id, existingApplied[0].id));
      }

      // Apply new promo
      await ctx.db.insert(appliedPromoCodes).values({
        userId,
        promoCodeId: promo[0].id
      });

      return {
        success: true,
        message: 'Promo code applied',
        discount: {
          code: promo[0].code,
          discountType: promo[0].discountType,
          discountValue: promo[0].discountValue,
          minPurchase: promo[0].minPurchase
        }
      };
    }),

  // Remove applied promo code
  removePromoCode: procedure
    .mutation(async ({ ctx }) => {
      const userId = ensureAuth(ctx);

      await ctx.db.delete(appliedPromoCodes).where(eq(appliedPromoCodes.userId, userId));

      return { success: true, message: 'Promo code removed' };
    }),

  // Calculate cart totals with tax and discount
  calculateTotals: procedure
    .query(async ({ ctx }) => {
      const userId = ensureAuth(ctx);

      const items = await ctx.db
        .select()
        .from(cartItems)
        .where(eq(cartItems.userId, userId))
        .innerJoin(products, eq(cartItems.productId, products.id))
        .leftJoin(productVariants, eq(cartItems.variantId, productVariants.id));

      let subtotal = 0;
      items.forEach((row) => {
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

        // Check minimum purchase requirement
        if (promo.minPurchase && subtotal < parseFloat(promo.minPurchase)) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: `Minimum purchase of $${promo.minPurchase} required`
          });
        }

        if (promo.discountType === 'percentage') {
          discount = (subtotal * parseFloat(promo.discountValue)) / 100;
        } else {
          discount = parseFloat(promo.discountValue);
        }

        discountCode = promo.code;
      }

      // Calculate tax (9.25% for Dallas, TX)
      const taxableAmount = subtotal - discount;
      const TAX_RATE = 0.0925;
      const tax = parseFloat((taxableAmount * TAX_RATE).toFixed(2));

      const total = parseFloat((taxableAmount + tax).toFixed(2));

      return {
        subtotal: parseFloat(subtotal.toFixed(2)),
        discount: parseFloat(discount.toFixed(2)),
        discountCode,
        tax,
        total,
        itemCount: items.length
      };
    })
});
