import { z } from 'zod';
import { router, procedure } from '../trpc';
import { products, categories } from '../../../db/schema';
import { eq, or, ilike, and, lte, gte } from 'drizzle-orm';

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
}); 