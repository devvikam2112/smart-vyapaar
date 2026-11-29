import { classifyItemStatus } from '@/lib/triage/engine';
import { formatIndianDate } from '@/lib/format/indian';
import type { InventoryItem } from '@/lib/types/domain';

export interface SheetsExportResult {
  spreadsheetId: string;
  spreadsheetUrl: string;
  exportedCount: number;
}

const STATUS_LABELS: Record<string, string> = {
  normal: 'Healthy',
  near_expiry: 'Urgent Clearance (Near Expiry)',
  expired: 'Expired - Action Required',
  low_stock: 'Restock Alert (Low Stock)',
  overstock: 'Overstocked (Bundle / Promo)',
};

export async function exportInventoryToGoogleSheet(params: {
  accessToken: string;
  businessName: string;
  items: InventoryItem[];
}): Promise<SheetsExportResult> {
  const { accessToken, businessName, items } = params;
  const title = `SmartVyapaar Inventory — ${businessName}`;

  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title },
      sheets: [
        {
          properties: {
            title: 'Inventory',
            gridProperties: { frozenRowCount: 1 },
          },
        },
      ],
    }),
  });

  if (createRes.status === 401 || createRes.status === 403) {
    throw new Error('SHEETS_REAUTH_REQUIRED');
  }
  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Google Sheets creation failed (${createRes.status}): ${errText}`);
  }

  const created = (await createRes.json()) as {
    spreadsheetId: string;
    spreadsheetUrl: string;
    sheets?: Array<{ properties?: { sheetId?: number } }>;
  };

  const sheetId = created.sheets?.[0]?.properties?.sheetId ?? 0;

  const headerRow = [
    'Item Name',
    'Category',
    'Quantity',
    'Unit Price (INR)',
    'Stock Valuation (INR)',
    'Date (DD/MM/YYYY)',
    'Date Type',
    'Min Threshold',
    'Triage Status',
    'Supplier',
  ];

  const dataRows = items.map((item) => {
    const status = classifyItemStatus(item);
    return [
      item.name,
      item.category,
      item.quantity,
      item.unitPrice,
      Math.round(item.quantity * item.unitPrice * 100) / 100,
      formatIndianDate(item.expiryOrRestockDate),
      item.dateType === 'expiry' ? 'Expiry Date' : 'Restock Date',
      item.minThreshold,
      STATUS_LABELS[status] ?? status,
      item.supplier ?? '',
    ];
  });

  const values = [headerRow, ...dataRows];

  const updateRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      created.spreadsheetId
    )}/values/Inventory!A1:J${values.length}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values }),
    }
  );

  if (!updateRes.ok) {
    const errText = await updateRes.text();
    throw new Error(`Failed to write rows to Google Sheet (${updateRes.status}): ${errText}`);
  }

  // Style header row cleanly in SmartVyapaar Deep Navy with white bold text
  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      created.spreadsheetId
    )}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [
          {
            repeatCell: {
              range: { sheetId, startRowIndex: 0, endRowIndex: 1 },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.043, green: 0.145, blue: 0.271 },
                  textFormat: {
                    foregroundColor: { red: 1, green: 1, blue: 1 },
                    bold: true,
                  },
                },
              },
              fields: 'userEnteredFormat(backgroundColor,textFormat)',
            },
          },
          {
            autoResizeDimensions: {
              dimensions: {
                sheetId,
                dimension: 'COLUMNS',
                startIndex: 0,
                endIndex: 10,
              },
            },
          },
        ],
      }),
    }
  );

  return {
    spreadsheetId: created.spreadsheetId,
    spreadsheetUrl: created.spreadsheetUrl,
    exportedCount: items.length,
  };
}
