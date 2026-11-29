import { z } from 'zod';
import { parseFlexibleDateInput } from '@/lib/format/indian';
import { sanitizeCsvCell, sanitizeText } from '@/lib/security/sanitize';
import { verifyGSTIN, verifyPAN } from '@/lib/validation/taxId';
import type {
  BusinessCategory,
  InventoryItem,
  PromoTone,
  SupportedLanguage,
} from '@/lib/types/domain';

export { sanitizeCsvCell, sanitizeText };

export const MAX_BULK_TEXT_CHARS = 50_000;
export const MAX_BULK_ROWS = 150;

export const inventoryItemInputSchema = z.object({
  name: z
    .string()
    .transform((v) => sanitizeText(v, 100))
    .refine((v) => v.length >= 2, 'Item name must be at least 2 characters.'),
  category: z
    .string()
    .optional()
    .default('General')
    .transform((v) => sanitizeText(v || 'General', 50) || 'General'),
  quantity: z.coerce
    .number({ error: 'Quantity must be a valid number.' })
    .refine(Number.isFinite, 'Quantity must be a finite number.')
    .refine((n) => n >= 0, 'Quantity cannot be negative.')
    .refine((n) => n <= 1_000_000, 'Quantity exceeds maximum allowed limit (10,00,000).'),
  unitPrice: z.coerce
    .number({ error: 'Unit price must be a valid number.' })
    .refine(Number.isFinite, 'Unit price must be a finite number.')
    .refine((n) => n >= 0, 'Unit price cannot be negative.')
    .refine((n) => n <= 10_000_000, 'Unit price exceeds maximum allowed limit.'),
  expiryOrRestockDate: z
    .string()
    .transform((v) => parseFlexibleDateInput(v))
    .refine((v): v is string => v !== null, 'Enter a valid date (DD/MM/YYYY or YYYY-MM-DD).'),
  dateType: z.enum(['expiry', 'restock']).optional().default('expiry'),
  minThreshold: z.coerce
    .number({ error: 'Minimum threshold must be a valid number.' })
    .refine(Number.isFinite, 'Minimum threshold must be finite.')
    .refine((n) => n >= 0, 'Minimum threshold cannot be negative.')
    .refine((n) => n <= 100_000, 'Minimum threshold is too large.')
    .optional()
    .default(5),
  maxThreshold: z.coerce
    .number({ error: 'Max threshold must be a valid number.' })
    .refine(Number.isFinite, 'Max threshold must be finite.')
    .refine((n) => n >= 0, 'Max threshold cannot be negative.')
    .refine((n) => n <= 1_000_000, 'Max threshold exceeds maximum allowed limit.')
    .optional(),
  supplier: z
    .string()
    .optional()
    .transform((v) => (v ? sanitizeText(v, 80) : undefined)),
  description: z
    .string()
    .optional()
    .transform((v) => (v ? sanitizeText(v, 240) : undefined)),
  dailySalesRate: z.coerce
    .number({ error: 'Daily sales rate must be a valid number.' })
    .refine(Number.isFinite, 'Daily sales rate must be finite.')
    .refine((n) => n >= 0, 'Daily sales rate cannot be negative.')
    .refine((n) => n <= 100_000, 'Daily sales rate exceeds maximum allowed limit.')
    .optional(),
});

export interface ValidatedInventoryInput {
  name: string;
  category: string;
  quantity: number;
  unitPrice: number;
  expiryOrRestockDate: string;
  dateType: 'expiry' | 'restock';
  minThreshold: number;
  maxThreshold?: number;
  supplier?: string;
  description?: string;
  dailySalesRate?: number;
}

export const stockAdjustmentSchema = z.object({
  action: z.enum(['sell', 'restock']),
  amount: z.coerce
    .number({ error: 'Quantity must be a valid number.' })
    .refine(Number.isFinite, 'Quantity must be finite.')
    .refine((n) => Number.isInteger(n) && n >= 1, 'Enter a whole number of at least 1 unit.')
    .refine((n) => n <= 1_000_000, 'Quantity exceeds maximum limit.'),
});

export const merchantProfileSchema = z
  .object({
    businessName: z
      .string()
      .transform((v) => sanitizeText(v, 80))
      .refine((v) => v.length >= 2, 'Business name is required.'),
    businessCategory: z.enum([
      'Grocery & Kirana',
      'Medical & Pharmacy',
      'Bakery & Dairy',
      'Clothing & Boutique',
      'General Store',
      'Stationery & Books',
      'Other Retail',
    ] satisfies [BusinessCategory, ...BusinessCategory[]]),
    ownerName: z
      .string()
      .transform((v) => sanitizeText(v, 60))
      .refine((v) => v.length >= 2, 'Owner name is required.'),
    shopLocation: z
      .string()
      .transform((v) => sanitizeText(v, 100))
      .refine((v) => v.length >= 2, 'Shop location is required.'),
    preferredLanguage: z.enum(['en', 'hi', 'mr'] satisfies [
      SupportedLanguage,
      ...SupportedLanguage[],
    ]),
    currency: z.literal('INR').default('INR'),
    phone: z
      .string()
      .optional()
      .transform((v) => (v ? sanitizeText(v, 20) : undefined)),
    taxIdType: z.enum(['gstin', 'pan', 'none']).optional().default('none'),
    gstin: z
      .string()
      .optional()
      .transform((v) => (v ? v.trim().toUpperCase() : undefined)),
    pan: z
      .string()
      .optional()
      .transform((v) => (v ? v.trim().toUpperCase() : undefined)),
  })
  .superRefine((data, ctx) => {
    if (data.taxIdType === 'gstin' && data.gstin) {
      const check = verifyGSTIN(data.gstin);
      if (!check.valid) {
        ctx.addIssue({
          code: 'custom',
          path: ['gstin'],
          message: check.message,
        });
      }
    }
    if (data.taxIdType === 'pan' && data.pan) {
      const check = verifyPAN(data.pan);
      if (!check.valid) {
        ctx.addIssue({
          code: 'custom',
          path: ['pan'],
          message: check.message,
        });
      }
    }
  });

export const merchantPatchSchema = z
  .object({
    dismissNotificationId: z.string().trim().min(1).max(120).optional(),
    preferredLanguage: z.enum(['en', 'hi', 'mr']).optional(),
  })
  .refine((d) => d.dismissNotificationId !== undefined || d.preferredLanguage !== undefined, {
    message: 'Provide at least one valid field to update.',
  });

export const signupSchema = z
  .object({
    ownerName: z
      .string()
      .transform((v) => sanitizeText(v, 60))
      .refine((v) => v.length >= 2, 'Owner name must be at least 2 characters.'),
    businessName: z
      .string()
      .transform((v) => sanitizeText(v, 80))
      .refine((v) => v.length >= 2, 'Shop / business name is required.'),
    businessCategory: z
      .enum([
        'Grocery & Kirana',
        'Medical & Pharmacy',
        'Bakery & Dairy',
        'Clothing & Boutique',
        'General Store',
        'Stationery & Books',
        'Other Retail',
      ] satisfies [BusinessCategory, ...BusinessCategory[]])
      .default('Grocery & Kirana'),
    shopLocation: z
      .string()
      .transform((v) => sanitizeText(v, 100))
      .refine((v) => v.length >= 2, 'Shop city / area is required.'),
    email: z.string().trim().toLowerCase().email('Please enter a valid email address.'),
    password: z.string().min(8, 'Password must be at least 8 characters.').max(100),
    taxIdType: z.enum(['gstin', 'pan']).default('pan'),
    taxIdValue: z
      .string()
      .trim()
      .toUpperCase()
      .min(10, 'Enter a valid 15-char GSTIN or 10-char PAN.'),
  })
  .superRefine((data, ctx) => {
    const check =
      data.taxIdType === 'gstin' ? verifyGSTIN(data.taxIdValue) : verifyPAN(data.taxIdValue);
    if (!check.valid) {
      ctx.addIssue({
        code: 'custom',
        path: ['taxIdValue'],
        message: check.message,
      });
    }
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export const customBundleInputSchema = z.object({
  title: z
    .string()
    .transform((v) => sanitizeText(v, 90))
    .refine((v) => v.length >= 3, 'Bundle title must be at least 3 characters.'),
  itemIds: z
    .array(z.string().trim().min(1).max(120))
    .min(2, 'Select at least 2 products to build a bundle.')
    .max(6),
  discountPercent: z.coerce.number().min(0).max(80).default(15),
});

export const promoRequestSchema = z.object({
  itemId: z.string().max(120).optional(),
  bundleId: z.string().max(240).optional(),
  bundleItemIds: z.array(z.string().max(120)).min(2).max(6).optional(),
  bundleTitle: z.string().max(120).optional(),
  customItemIds: z.array(z.string().max(120)).min(2).max(6).optional(),
  customBundleTitle: z.string().max(90).optional(),
  promotionType: z
    .enum(['clearance', 'bundle', 'restock_arrival', 'festival_offer'])
    .default('clearance'),
  discountPercent: z.coerce.number().min(0).max(90).default(20),
  language: z.enum(['en', 'hi', 'mr']).default('en'),
  tone: z
    .enum([
      'friendly',
      'urgent',
      'festive',
      'formal',
      'professional',
      'attractive',
      'local',
    ] satisfies [PromoTone, ...PromoTone[]])
    .default('friendly'),
  includeMapsLink: z.boolean().optional().default(true),
});

export interface BulkParseError {
  line: number;
  raw: string;
  error: string;
}

export interface BulkParseResult {
  validItems: ValidatedInventoryInput[];
  errors: BulkParseError[];
}

function splitDelimitedLine(line: string): string[] {
  if (line.includes('\t')) return line.split('\t').map((s) => s.trim());
  if (line.includes('|')) return line.split('|').map((s) => s.trim());

  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

/**
 * Parses pasted text or CSV inventory records into validated item payloads.
 * Enforces character and row caps to protect API handlers from oversized input.
 * Supported column order:
 * Item Name, Quantity, Unit Price, Expiry/Restock Date [, Category, MinThreshold, DateType]
 */
export function parseStructuredInventoryText(rawText: string): BulkParseResult {
  const safeText = typeof rawText === 'string' ? rawText.slice(0, MAX_BULK_TEXT_CHARS) : '';
  const allLines = safeText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const lines = allLines.slice(0, MAX_BULK_ROWS);
  const validItems: ValidatedInventoryInput[] = [];
  const errors: BulkParseError[] = [];

  if (allLines.length > MAX_BULK_ROWS) {
    errors.push({
      line: MAX_BULK_ROWS + 1,
      raw: `${allLines.length} lines provided`,
      error: `Maximum ${MAX_BULK_ROWS} rows can be imported per batch; extra rows were skipped.`,
    });
  }

  lines.forEach((line, index) => {
    const cells = splitDelimitedLine(line);
    if (
      index === 0 &&
      cells[0] &&
      /^(item|product|name)/i.test(cells[0]) &&
      cells[1] &&
      /^(qty|quantity)/i.test(cells[1])
    ) {
      return;
    }

    if (cells.length < 4) {
      errors.push({
        line: index + 1,
        raw: sanitizeText(line, 120),
        error: 'Expected at least 4 columns: Item Name, Quantity, Unit Price, Date.',
      });
      return;
    }

    const [name, qtyRaw, priceRaw, dateRaw, categoryRaw, minThresholdRaw, dateTypeRaw] = cells;
    const candidate = {
      name,
      quantity: qtyRaw,
      unitPrice: priceRaw?.replace(/[₹,\s]/g, ''),
      expiryOrRestockDate: dateRaw,
      category: categoryRaw || 'General',
      minThreshold: minThresholdRaw || 5,
      dateType: dateTypeRaw?.toLowerCase() === 'restock' ? 'restock' : 'expiry',
    };

    const parsed = inventoryItemInputSchema.safeParse(candidate);
    if (parsed.success) {
      validItems.push(parsed.data);
    } else {
      errors.push({
        line: index + 1,
        raw: sanitizeText(line, 120),
        error: parsed.error.issues.map((i) => i.message).join(' '),
      });
    }
  });

  return { validItems, errors };
}

/**
 * Serializes merchant inventory into formula-injection-safe CSV output.
 */
export function exportInventoryToCsv(items: InventoryItem[]): string {
  const headers = [
    'Item Name',
    'Category',
    'Quantity',
    'Unit Price (INR)',
    'Date (YYYY-MM-DD)',
    'Date Type',
    'Min Threshold',
    'Supplier',
    'Description',
  ];

  const rows = items.map((item) =>
    [
      sanitizeCsvCell(item.name),
      sanitizeCsvCell(item.category),
      sanitizeCsvCell(item.quantity),
      sanitizeCsvCell(item.unitPrice),
      sanitizeCsvCell(item.expiryOrRestockDate),
      sanitizeCsvCell(item.dateType),
      sanitizeCsvCell(item.minThreshold),
      sanitizeCsvCell(item.supplier ?? ''),
      sanitizeCsvCell(item.description ?? ''),
    ].join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}
