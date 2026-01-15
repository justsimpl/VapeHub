import { z } from 'zod';
import { router, procedure } from '../trpc';
import { products, categories, productVariants, stockNotifications } from '../../../db/schema';
import { eq, or, ilike, and, lte, gte, inArray, ne } from 'drizzle-orm';

// Zod schemas for validation
const productIdSchema = z.object({
  productId: z.string().uuid()
});

const trackARViewSchema = z.object({
  productId: z.string().uuid()
});

const categoryFilterSchema = z.object({
  slug: z.string()
});

const searchSchema = z.object({
  query: z.string().min(1)
});

const filterSchema = z.object({
  category: z.string().optional(),
  priceMin: z.number().optional(),
  priceMax: z.number().optional(),
  brand: z.string().optional(),
  inStock: z.boolean().optional()
});

const searchAndFilterSchema = z.object({
  query: z.string().optional(),
  category: z.string().optional(),
  priceMin: z.number().optional(),
  priceMax: z.number().optional(),
  brand: z.string().optional(),
  inStock: z.boolean().optional()
});

const variantIdSchema = z.object({
  variantId: z.string().uuid()
});

const stockNotificationSchema = z.object({
  email: z.string().email(),
  productId: z.string().uuid(),
  variantId: z.string().uuid().optional()
});

const limitSchema = z.object({
  limit: z.number().optional().default(6)
});

export const productRouter = router({
  // Get all products for ProductsPageProps
  getProductsPageProps: procedure
    .query(async ({ ctx }) => {
      const allProducts = await ctx.db.select().from(products);
      return {
        products: allProducts
      };
    }),

  // Get single product for ProductCardProps
  getProductCardProps: procedure
    .input(productIdSchema)
    .query(async ({ ctx, input }) => {
      const product = await ctx.db.select()
        .from(products)
        .where(eq(products.id, input.productId))
        .limit(1);
      
      if (!product[0]) {
        throw new Error('Product not found');
      }
      
      return {
        product: product[0]
        // onViewAR will be handled client-side
      };
    }),

  // Get product for ARViewModalProps
  getARViewModalProps: procedure
    .input(productIdSchema)
    .query(async ({ ctx, input }) => {
      const product = await ctx.db.select()
        .from(products)
        .where(eq(products.id, input.productId))
        .limit(1);
      
      if (!product[0]) {
        throw new Error('Product not found');
      }
      
      return {
        product: product[0],
        isOpen: false, // Client-side state
        // onClose will be handled client-side
      };
    }),

  // Get AR instructions props
  getARInstructionsProps: procedure
    .query(async ({ ctx }) => {
      // Could include user preferences, dismissed state, etc.
      return {
        // onDismiss will be handled client-side
      };
    }),

  // Track AR view interaction (from onViewARFn)
  trackARView: procedure
    .input(trackARViewSchema)
    .mutation(async ({ ctx, input }) => {
      // Log AR view interaction
      console.log('AR view tracked for product:', input.productId);
      
      // Could save to analytics table in the future
      // await ctx.db.insert(analyticsEvents).values({
      //   eventType: 'ar_view',
      //   productId: input.productId,
      //   timestamp: new Date()
      // });
      
      return { success: true };
    }),

  // Handle AR dismissal (from onDismissFn)
  handleARDismiss: procedure
    .input(trackARViewSchema)
    .mutation(async ({ ctx, input }) => {
      console.log('AR instructions dismissed for product:', input.productId);

      // Could save user preference to not show instructions again
      return { success: true };
    }),

  // Get featured, on-sale, and new arrival products
  getFeaturedProducts: procedure
    .query(async ({ ctx }) => {
      const featuredProducts = await ctx.db.select()
        .from(products)
        .where(or(
          eq(products.isFeatured, true),
          eq(products.isOnSale, true),
          eq(products.isNewArrival, true)
        ));
      return { products: featuredProducts };
    }),

  // Get all categories
  getCategories: procedure
    .query(async ({ ctx }) => {
      const allCategories = await ctx.db.select().from(categories);
      return { categories: allCategories };
    }),

  // Get products by category slug
  getProductsByCategory: procedure
    .input(categoryFilterSchema)
    .query(async ({ ctx, input }) => {
      const categoryProducts = await ctx.db.select()
        .from(products)
        .where(eq(products.category, input.slug));
      return { products: categoryProducts };
    }),

  // Search products by name and description
  searchProducts: procedure
    .input(searchSchema)
    .query(async ({ ctx, input }) => {
      const searchResults = await ctx.db.select()
        .from(products)
        .where(or(
          ilike(products.name, `%${input.query}%`),
          ilike(products.description, `%${input.query}%`)
        ));
      return { products: searchResults };
    }),

  // Filter products by criteria
  filterProducts: procedure
    .input(filterSchema)
    .query(async ({ ctx, input }) => {
      const conditions = [];

      if (input.category) {
        conditions.push(eq(products.category, input.category));
      }
      if (input.brand) {
        conditions.push(eq(products.brand, input.brand));
      }
      if (input.priceMin !== undefined) {
        conditions.push(gte(products.price, input.priceMin.toString()));
      }
      if (input.priceMax !== undefined) {
        conditions.push(lte(products.price, input.priceMax.toString()));
      }
      if (input.inStock) {
        conditions.push(gte(products.inventory, 1));
      }

      const filteredProducts = await ctx.db.select()
        .from(products)
        .where(conditions.length > 0 ? and(...conditions) : undefined);

      return { products: filteredProducts };
    }),

  // Get available brands and price range for filter UI
  getFilterOptions: procedure
    .query(async ({ ctx }) => {
      const allProducts = await ctx.db.select().from(products);

      const brands = [...new Set(allProducts
        .map(p => p.brand)
        .filter(Boolean)
        .sort())] as string[];

      const prices = allProducts
        .map(p => parseFloat(p.price))
        .sort((a, b) => a - b);

      const minPrice = prices[0] || 0;
      const maxPrice = prices[prices.length - 1] || 0;

      return { brands, minPrice, maxPrice };
    }),

  // Search and filter combined
  searchAndFilterProducts: procedure
    .input(searchAndFilterSchema)
    .query(async ({ ctx, input }) => {
      const conditions = [];

      if (input.query) {
        conditions.push(or(
          ilike(products.name, `%${input.query}%`),
          ilike(products.description, `%${input.query}%`)
        ));
      }
      if (input.category) {
        conditions.push(eq(products.category, input.category));
      }
      if (input.brand) {
        conditions.push(eq(products.brand, input.brand));
      }
      if (input.priceMin !== undefined) {
        conditions.push(gte(products.price, input.priceMin.toString()));
      }
      if (input.priceMax !== undefined) {
        conditions.push(lte(products.price, input.priceMax.toString()));
      }
      if (input.inStock) {
        conditions.push(gte(products.inventory, 1));
      }

      const results = await ctx.db.select()
        .from(products)
        .where(conditions.length > 0 ? and(...conditions) : undefined);

      return { products: results };
    }),

  // Get all variants for a product
  getProductVariants: procedure
    .input(productIdSchema)
    .query(async ({ ctx, input }) => {
      const variants = await ctx.db.select()
        .from(productVariants)
        .where(eq(productVariants.productId, input.productId));

      return { variants };
    }),

  // Get stock status for a specific variant
  getVariantStock: procedure
    .input(variantIdSchema)
    .query(async ({ ctx, input }) => {
      const variant = await ctx.db.select()
        .from(productVariants)
        .where(eq(productVariants.id, input.variantId))
        .limit(1);

      if (!variant[0]) {
        throw new Error('Variant not found');
      }

      const { inventory, isAvailable } = variant[0];

      return {
        inventory,
        isAvailable,
        isOutOfStock: inventory === 0,
        isLowStock: inventory > 0 && inventory < 10
      };
    }),

  // Get related products based on category and tags
  getRelatedProducts: procedure
    .input(productIdSchema.merge(limitSchema))
    .query(async ({ ctx, input }) => {
      const product = await ctx.db.select()
        .from(products)
        .where(eq(products.id, input.productId))
        .limit(1);

      if (!product[0]) {
        throw new Error('Product not found');
      }

      const { category } = product[0];
      const limit = input.limit || 6;

      // Get related products from same category, excluding current product
      const relatedProducts = await ctx.db.select()
        .from(products)
        .where(
          category
            ? and(
                eq(products.category, category),
                ne(products.id, input.productId) // Exclude current product
              )
            : ne(products.id, input.productId)
        )
        .limit(limit);

      return { products: relatedProducts };
    }),

  // Subscribe to stock notifications
  subscribeToStockNotification: procedure
    .input(stockNotificationSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        await ctx.db.insert(stockNotifications).values({
          email: input.email,
          productId: input.productId,
          variantId: input.variantId,
          createdAt: new Date()
        });
        return { success: true, message: 'Stock notification subscription created' };
      } catch (error) {
        throw new Error('Failed to create stock notification subscription');
      }
    }),
}); 