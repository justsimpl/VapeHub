import { parse } from 'fast-csv';
import { z } from 'zod';
import { Readable } from 'stream';

// Product CSV schema
const ProductCSVSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  price: z.string().transform((val) => parseFloat(val)).pipe(z.number().min(0)),
  salePrice: z.string().transform((val) => (val ? parseFloat(val) : null)).optional().nullable(),
  category: z.string().optional(),
  brand: z.string().optional(),
  inventory: z.string().transform((val) => parseInt(val, 10)).pipe(z.number().min(0)),
  thumbnailUrl: z.string().optional(),
  description: z.string().optional(),
  isFeatured: z.string().transform((val) => val?.toLowerCase() === 'true').optional(),
  isOnSale: z.string().transform((val) => val?.toLowerCase() === 'true').optional(),
  isNewArrival: z.string().transform((val) => val?.toLowerCase() === 'true').optional(),
});

export type ProductCSVRow = z.infer<typeof ProductCSVSchema>;

export interface ParsedProduct {
  name: string;
  price: number;
  salePrice: number | null;
  category: string | null;
  brand: string | null;
  inventory: number;
  thumbnailUrl: string;
  description: string | null;
  isFeatured: boolean;
  isOnSale: boolean;
  isNewArrival: boolean;
}

export interface ParseResult {
  products: ParsedProduct[];
  errors: Array<{
    row: number;
    error: string;
    data?: Record<string, unknown>;
  }>;
  totalRows: number;
  successCount: number;
  errorCount: number;
}

export async function parseProductsCSV(fileBuffer: Buffer): Promise<ParseResult> {
  const products: ParsedProduct[] = [];
  const errors: Array<{
    row: number;
    error: string;
    data?: Record<string, unknown>;
  }> = [];
  let rowNumber = 0;

  return new Promise((resolve, reject) => {
    const stream = Readable.from([fileBuffer]);

    parse({ headers: true, ignoreEmpty: true })
      .on('data', (data: Record<string, string>) => {
        rowNumber++;

        try {
          const validated = ProductCSVSchema.parse(data);

          products.push({
            name: validated.name,
            price: validated.price,
            salePrice: validated.salePrice || null,
            category: validated.category || null,
            brand: validated.brand || null,
            inventory: validated.inventory,
            thumbnailUrl: validated.thumbnailUrl || '',
            description: validated.description || null,
            isFeatured: validated.isFeatured || false,
            isOnSale: validated.isOnSale || false,
            isNewArrival: validated.isNewArrival || false,
          });
        } catch (error) {
          const zodError = error instanceof z.ZodError ? error : null;
          const errorMessage = zodError
            ? zodError.issues.map((e: any) => `${e.path.join('.')}: ${e.message}`).join('; ')
            : 'Invalid data';

          errors.push({
            row: rowNumber,
            error: errorMessage,
            data,
          });
        }
      })
      .on('end', () => {
        resolve({
          products,
          errors,
          totalRows: rowNumber,
          successCount: products.length,
          errorCount: errors.length,
        });
      })
      .on('error', (error) => {
        reject(error);
      });

    stream.pipe(parse({ headers: true, ignoreEmpty: true }));
  });
}

export function validateCSVHeaders(headers: string[]): boolean {
  const requiredHeaders = ['name', 'price', 'inventory'];
  return requiredHeaders.every((header) => headers.includes(header));
}
