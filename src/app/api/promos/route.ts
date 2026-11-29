import { NextResponse } from 'next/server';
import { generatePromoWithGemini } from '@/lib/ai/gemini';
import { requireApiSession } from '@/lib/auth/apiGuard';
import { getMerchantWorkspace, recordActivity } from '@/lib/db/repository';
import { runDeterministicTriage } from '@/lib/triage/engine';
import type { InventoryItem } from '@/lib/types/domain';
import { promoRequestSchema, sanitizeText } from '@/lib/validation/inventory';

function resolveAiBundleItems(bundleId: string, items: InventoryItem[]): InventoryItem[] {
  const suffix = bundleId.replace(/^ai-bundle-/, '');
  if (!suffix) return [];

  const byId = new Map(items.map((item) => [item.id, item]));
  if (suffix.includes('--')) {
    return suffix
      .split('--')
      .map((id) => byId.get(id))
      .filter((x): x is InventoryItem => Boolean(x));
  }

  // Legacy single-dash concatenation fallback: match known item IDs cleanly
  return items.filter((item) => suffix.includes(item.id));
}

export async function POST(request: Request) {
  const guard = await requireApiSession(request, 40);
  if ('errorResponse' in guard) return guard.errorResponse;
  const { session } = guard;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = promoRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid promotion parameters.', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const workspace = await getMerchantWorkspace(session.mode, session.id);
  const {
    itemId,
    bundleId,
    bundleItemIds,
    bundleTitle,
    customItemIds,
    customBundleTitle,
    promotionType,
    discountPercent,
    language,
    tone,
    includeMapsLink,
  } = parsed.data;

  let productName = 'Store Specials';
  let originalPrice = 100;
  let bundleItems: string[] | undefined;

  if (customItemIds && customItemIds.length >= 2) {
    const matched = customItemIds
      .map((id) => workspace.items.find((i) => i.id === id))
      .filter((x): x is InventoryItem => Boolean(x));
    if (matched.length >= 2) {
      bundleItems = matched.map((m) => m.name);
      productName =
        sanitizeText(customBundleTitle || '', 90) || `${matched[0].name} + ${matched[1].name} Combo`;
      originalPrice = Math.round(matched.reduce((s, m) => s + m.unitPrice, 0) * 100) / 100;
    }
  } else if (bundleId) {
    const savedCustom = (workspace.customBundles ?? []).find((b) => b.id === bundleId);
    if (savedCustom) {
      productName = savedCustom.title;
      originalPrice = savedCustom.originalTotal;
      bundleItems = savedCustom.itemNames;
    } else if (bundleItemIds && bundleItemIds.length >= 2) {
      const matched = bundleItemIds
        .map((id) => workspace.items.find((i) => i.id === id))
        .filter((x): x is InventoryItem => Boolean(x));
      if (matched.length >= 2) {
        bundleItems = matched.map((m) => m.name);
        productName =
          sanitizeText(bundleTitle || '', 110) ||
          `${matched[0].name} + ${matched[1].name} Smart Combo`;
        originalPrice = Math.round(matched.reduce((s, m) => s + m.unitPrice, 0) * 100) / 100;
      }
    } else {
      const triage = runDeterministicTriage(workspace.items);
      const bundle = triage.smartBundling.find((b) => b.id === bundleId);
      if (bundle) {
        productName = bundle.title;
        originalPrice = bundle.originalTotal;
        bundleItems = bundle.itemNames;
      } else if (bundleId.startsWith('ai-bundle-')) {
        const aiItems = resolveAiBundleItems(bundleId, workspace.items);
        if (aiItems.length >= 2) {
          bundleItems = aiItems.map((m) => m.name);
          productName =
            sanitizeText(bundleTitle || '', 110) ||
            `${aiItems[0].name} + ${aiItems[1].name} Smart Combo`;
          originalPrice = Math.round(aiItems.reduce((s, m) => s + m.unitPrice, 0) * 100) / 100;
        }
      }
    }
  } else if (itemId) {
    const item = workspace.items.find((i) => i.id === itemId);
    if (item) {
      productName = item.name;
      originalPrice = item.unitPrice;
    }
  } else if (workspace.items.length > 0) {
    const first = workspace.items[0];
    productName = first.name;
    originalPrice = first.unitPrice;
  }

  const discountedPrice = Math.max(
    1,
    Math.round(originalPrice * (1 - discountPercent / 100) * 100) / 100
  );

  const shopMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${workspace.profile.businessName} ${workspace.profile.shopLocation}`.trim()
  )}`;

  const promo = await generatePromoWithGemini({
    productName,
    originalPrice,
    discountedPrice,
    discountPercent,
    bundleItems,
    promotionType,
    language,
    tone,
    shopName: workspace.profile.businessName,
    shopLocation: workspace.profile.shopLocation,
    includeMapsLink,
    shopMapsUrl,
  });

  await recordActivity(
    session.mode,
    session.id,
    'promo_created',
    `Generated ${language.toUpperCase()} (${tone}) promo for "${productName}".`
  );

  return NextResponse.json({ promo, productName, originalPrice, discountedPrice });
}
