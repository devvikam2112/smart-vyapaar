import crypto from 'node:crypto';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { isFirestoreConfigured } from '@/lib/config/env';
import {
  authenticateLocalMerchant,
  getTenantStorageKey,
  registerLocalMerchant,
  type TenantMode,
} from '@/lib/db/authRepository';
import {
  blobReadJson,
  blobWriteJson,
  getTenantBlobPath,
  isVercelBlobConfigured,
} from '@/lib/db/blobStore';
import {
  createDemoActivities,
  createDemoCustomBundles,
  createDemoInventory,
  createDemoProfile,
} from '@/lib/db/demoSeed';
import { loadFromFirestore, saveToFirestore } from '@/lib/db/firestoreStore';
import {
  readLocalDb,
  type TenantWorkspace,
  withFileLock,
  writeLocalDb,
} from '@/lib/db/localStore';
import { buildLiveNotifications } from '@/lib/db/notificationService';
import type {
  ActivityLog,
  CustomBundle,
  InventoryItem,
  MerchantProfile,
} from '@/lib/types/domain';
import { verifyGSTIN, verifyPAN } from '@/lib/validation/taxId';
import type { ValidatedInventoryInput } from '@/lib/validation/inventory';

export {
  authenticateLocalMerchant,
  buildLiveNotifications,
  getTenantStorageKey,
  registerLocalMerchant,
  type TenantMode,
};

function createInitialWorkspace(
  mode: TenantMode,
  tenantKey: string,
  userHints?: { name?: string; email?: string }
): TenantWorkspace {
  if (mode === 'demo') {
    return {
      profile: createDemoProfile(tenantKey),
      items: createDemoInventory(),
      customBundles: createDemoCustomBundles(),
      activities: createDemoActivities(),
      dismissedNotificationIds: [],
    };
  }
  return {
    profile: {
      id: tenantKey,
      businessName: userHints?.name ? `${userHints.name}'s Store` : 'My SmartVyapaar Store',
      businessCategory: 'General Store',
      ownerName: userHints?.name || 'Shop Owner',
      shopLocation: 'India',
      preferredLanguage: 'en',
      currency: 'INR',
      email: userHints?.email,
      taxIdType: 'none',
      taxIdVerified: false,
      updatedAt: new Date().toISOString(),
    },
    items: [],
    customBundles: [],
    activities: [
      {
        id: `act-${crypto.randomUUID().slice(0, 8)}`,
        action: 'profile_updated',
        summary: 'Initialized private merchant workspace.',
        timestamp: new Date().toISOString(),
      },
    ],
    dismissedNotificationIds: [],
  };
}

async function resolveOrCreateWorkspaceFromStore(
  mode: TenantMode,
  userId: string,
  userHints?: { name?: string; email?: string }
): Promise<{ tenantKey: string; workspace: TenantWorkspace }> {
  const tenantKey = getTenantStorageKey(mode, userId);

  if (mode === 'google' && isFirestoreConfigured()) {
    const remote = await loadFromFirestore(tenantKey);
    if (remote) return { tenantKey, workspace: remote };
  }

  if (isVercelBlobConfigured()) {
    let workspace = await blobReadJson<TenantWorkspace>(getTenantBlobPath(tenantKey));
    if (!workspace) {
      workspace = createInitialWorkspace(mode, tenantKey, userHints);
      await blobWriteJson(getTenantBlobPath(tenantKey), workspace);
      if (mode === 'google' && isFirestoreConfigured()) {
        await saveToFirestore(tenantKey, workspace);
      }
    } else if (!workspace.customBundles) {
      workspace.customBundles = mode === 'demo' ? createDemoCustomBundles() : [];
    }
    return { tenantKey, workspace };
  }

  return withFileLock(async () => {
    const db = await readLocalDb();
    let workspace = db.tenants[tenantKey];
    if (!workspace) {
      workspace = createInitialWorkspace(mode, tenantKey, userHints);
      db.tenants[tenantKey] = workspace;
      await writeLocalDb(db);
      if (mode === 'google' && isFirestoreConfigured()) {
        await saveToFirestore(tenantKey, workspace);
      }
    } else if (!workspace.customBundles) {
      workspace.customBundles = mode === 'demo' ? createDemoCustomBundles() : [];
    }
    return { tenantKey, workspace };
  });
}

async function mutateTenantWorkspace<T>(
  mode: TenantMode,
  userId: string,
  mutator: (workspace: TenantWorkspace, tenantKey: string) => { result: T; changed: boolean }
): Promise<T> {
  const tenantKey = getTenantStorageKey(mode, userId);

  if (isVercelBlobConfigured()) {
    const { workspace } = await resolveOrCreateWorkspaceFromStore(mode, userId);
    const { result, changed } = mutator(workspace, tenantKey);
    if (changed) {
      await blobWriteJson(getTenantBlobPath(tenantKey), workspace);
      if (mode === 'google' && isFirestoreConfigured()) {
        await saveToFirestore(tenantKey, workspace);
      }
    }
    return result;
  }

  return withFileLock(async () => {
    const db = await readLocalDb();
    let workspace = db.tenants[tenantKey];
    let created = false;
    if (!workspace) {
      if (mode === 'google' && isFirestoreConfigured()) {
        workspace =
          (await loadFromFirestore(tenantKey)) ?? createInitialWorkspace(mode, tenantKey);
      } else {
        workspace = createInitialWorkspace(mode, tenantKey);
      }
      created = true;
    } else if (!workspace.customBundles) {
      workspace.customBundles = mode === 'demo' ? createDemoCustomBundles() : [];
    }

    const { result, changed } = mutator(workspace, tenantKey);
    if (changed || created) {
      db.tenants[tenantKey] = workspace;
      await writeLocalDb(db);
      if (mode === 'google' && isFirestoreConfigured()) {
        await saveToFirestore(tenantKey, workspace);
      }
    }
    return result;
  });
}

function appendActivity(
  workspace: TenantWorkspace,
  action: ActivityLog['action'],
  summary: string,
  timestamp = new Date().toISOString()
): void {
  workspace.activities.unshift({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    action,
    summary,
    timestamp,
  });
  workspace.activities = workspace.activities.slice(0, 25);
}

/**
 * Loads or lazily initializes an isolated merchant workspace for the active tenant.
 */
export async function getMerchantWorkspace(
  mode: TenantMode,
  userId: string,
  userHints?: { name?: string; email?: string }
): Promise<TenantWorkspace> {
  const { workspace } = await resolveOrCreateWorkspaceFromStore(mode, userId, userHints);
  return workspace;
}

/**
 * Updates merchant profile details and re-verifies GSTIN/PAN status atomically.
 */
export async function updateMerchantProfile(
  mode: TenantMode,
  userId: string,
  profilePatch: Omit<MerchantProfile, 'id' | 'updatedAt' | 'email' | 'taxIdVerified' | 'taxIdDetails'>
): Promise<MerchantProfile> {
  return mutateTenantWorkspace(mode, userId, (workspace, tenantKey) => {
    let taxIdVerified = false;
    let taxIdDetails: string | undefined;
    let normalizedGstin = profilePatch.gstin;
    let normalizedPan = profilePatch.pan;

    if (profilePatch.taxIdType === 'gstin' && profilePatch.gstin) {
      const res = verifyGSTIN(profilePatch.gstin);
      taxIdVerified = res.valid;
      taxIdDetails = res.message;
      normalizedGstin = res.normalized;
      if (res.extractedPan) normalizedPan = res.extractedPan;
    } else if (profilePatch.taxIdType === 'pan' && profilePatch.pan) {
      const res = verifyPAN(profilePatch.pan);
      taxIdVerified = res.valid;
      taxIdDetails = res.message;
      normalizedPan = res.normalized;
    }

    const now = new Date().toISOString();
    workspace.profile = {
      ...workspace.profile,
      ...profilePatch,
      gstin: normalizedGstin,
      pan: normalizedPan,
      taxIdVerified,
      taxIdDetails,
      id: tenantKey,
      updatedAt: now,
    };

    appendActivity(
      workspace,
      'profile_updated',
      `Updated business profile for ${workspace.profile.businessName}.`,
      now
    );
    return { result: workspace.profile, changed: true };
  });
}

export async function addInventoryItem(
  mode: TenantMode,
  userId: string,
  input: ValidatedInventoryInput
): Promise<InventoryItem> {
  return mutateTenantWorkspace(mode, userId, (workspace) => {
    const now = new Date().toISOString();
    const item: InventoryItem = {
      id: `item-${crypto.randomUUID().slice(0, 8)}`,
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    workspace.items.unshift(item);
    appendActivity(
      workspace,
      'added',
      `Added "${item.name}" (${item.quantity} units @ ₹${item.unitPrice}).`,
      now
    );
    return { result: item, changed: true };
  });
}

export async function addBulkInventoryItems(
  mode: TenantMode,
  userId: string,
  inputs: ValidatedInventoryInput[]
): Promise<InventoryItem[]> {
  return mutateTenantWorkspace(mode, userId, (workspace) => {
    const now = new Date().toISOString();
    const created: InventoryItem[] = inputs.map((input) => ({
      id: `item-${crypto.randomUUID().slice(0, 8)}`,
      ...input,
      createdAt: now,
      updatedAt: now,
    }));
    workspace.items.unshift(...created);
    appendActivity(
      workspace,
      'imported',
      `Bulk imported ${created.length} product(s) into inventory.`,
      now
    );
    return { result: created, changed: true };
  });
}

export async function seedSampleStoreForMerchant(
  mode: TenantMode,
  userId: string
): Promise<{ addedCount: number; items: InventoryItem[] }> {
  return mutateTenantWorkspace(mode, userId, (workspace) => {
    const sampleItems = createDemoInventory();
    const existingNames = new Set(workspace.items.map((i) => i.name.toLowerCase()));
    const freshItems = sampleItems
      .filter((s) => !existingNames.has(s.name.toLowerCase()))
      .map((s) => ({
        ...s,
        id: `sample-${crypto.randomUUID().slice(0, 8)}`,
      }));

    if (freshItems.length === 0) {
      return { result: { addedCount: 0, items: workspace.items }, changed: false };
    }

    workspace.items.unshift(...freshItems);
    appendActivity(
      workspace,
      'imported',
      `Loaded ${freshItems.length} curated sample products for quick evaluation.`
    );
    return { result: { addedCount: freshItems.length, items: workspace.items }, changed: true };
  });
}

export async function updateInventoryItem(
  mode: TenantMode,
  userId: string,
  itemId: string,
  input: ValidatedInventoryInput
): Promise<InventoryItem | null> {
  return mutateTenantWorkspace(mode, userId, (workspace) => {
    const index = workspace.items.findIndex((i) => i.id === itemId);
    if (index === -1) return { result: null, changed: false };

    const existing = workspace.items[index];
    const now = new Date().toISOString();
    const updated: InventoryItem = {
      ...existing,
      ...input,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: now,
    };

    workspace.items[index] = updated;
    appendActivity(
      workspace,
      'updated',
      `Updated "${updated.name}" (Qty: ${updated.quantity}, ₹${updated.unitPrice}).`,
      now
    );
    return { result: updated, changed: true };
  });
}

export async function adjustInventoryStock(
  mode: TenantMode,
  userId: string,
  itemId: string,
  action: 'sell' | 'restock',
  amount: number
): Promise<{ item?: InventoryItem; error?: string; status?: number }> {
  return mutateTenantWorkspace<{ item?: InventoryItem; error?: string; status?: number }>(
    mode,
    userId,
    (workspace) => {
      const index = workspace.items.findIndex((i) => i.id === itemId);
      if (index === -1) {
        return { result: { error: 'Inventory item not found.', status: 404 }, changed: false };
      }

      const existing = workspace.items[index];
      if (action === 'sell' && amount > existing.quantity) {
        return {
          result: {
            error: `Cannot sell ${amount} unit(s) — only ${existing.quantity} unit(s) currently on shelf.`,
            status: 400,
          },
          changed: false,
        };
      }

      const nextQuantity =
        action === 'sell' ? existing.quantity - amount : existing.quantity + amount;
      const now = new Date().toISOString();
      const updated: InventoryItem = {
        ...existing,
        quantity: nextQuantity,
        updatedAt: now,
      };

      workspace.items[index] = updated;
      const hitLowStock = action === 'sell' && nextQuantity <= existing.minThreshold;
      appendActivity(
        workspace,
        'updated',
        action === 'sell'
          ? `Sold ${amount} unit(s) of "${updated.name}" (${nextQuantity} left${hitLowStock ? ' • Low Stock triggered' : ''}).`
          : `Restocked +${amount} unit(s) of "${updated.name}" (${nextQuantity} in stock).`,
        now
      );
      return { result: { item: updated }, changed: true };
    }
  );
}

export async function deleteInventoryItem(
  mode: TenantMode,
  userId: string,
  itemId: string
): Promise<boolean> {
  return mutateTenantWorkspace(mode, userId, (workspace) => {
    const target = workspace.items.find((i) => i.id === itemId);
    if (!target) return { result: false, changed: false };

    workspace.items = workspace.items.filter((i) => i.id !== itemId);
    appendActivity(workspace, 'deleted', `Removed "${target.name}" from inventory.`);
    return { result: true, changed: true };
  });
}

export async function addCustomBundle(
  mode: TenantMode,
  userId: string,
  input: { title: string; itemIds: string[]; discountPercent: number }
): Promise<CustomBundle> {
  return mutateTenantWorkspace(mode, userId, (workspace) => {
    const selectedItems = input.itemIds
      .map((id) => workspace.items.find((i) => i.id === id))
      .filter((x): x is InventoryItem => Boolean(x));

    if (selectedItems.length < 2) {
      throw new Error('INVALID_BUNDLE_ITEMS');
    }

    const originalTotal =
      Math.round(selectedItems.reduce((sum, item) => sum + item.unitPrice, 0) * 100) / 100;
    const bundlePrice = Math.max(
      1,
      Math.round(originalTotal * (1 - input.discountPercent / 100))
    );

    const bundle: CustomBundle = {
      id: `custom-${crypto.randomUUID().slice(0, 8)}`,
      title: input.title,
      itemIds: selectedItems.map((i) => i.id),
      itemNames: selectedItems.map((i) => i.name),
      originalTotal,
      discountPercent: input.discountPercent,
      bundlePrice,
      createdAt: new Date().toISOString(),
    };

    workspace.customBundles.unshift(bundle);
    appendActivity(
      workspace,
      'promo_created',
      `Created custom bundle "${bundle.title}" (${bundle.discountPercent}% OFF).`,
      bundle.createdAt
    );
    return { result: bundle, changed: true };
  });
}

export async function deleteCustomBundle(
  mode: TenantMode,
  userId: string,
  bundleId: string
): Promise<boolean> {
  return mutateTenantWorkspace(mode, userId, (workspace) => {
    const before = workspace.customBundles.length;
    workspace.customBundles = workspace.customBundles.filter((b) => b.id !== bundleId);
    if (workspace.customBundles.length === before) return { result: false, changed: false };
    return { result: true, changed: true };
  });
}

export async function resetDemoWorkspace(userId: string): Promise<TenantWorkspace> {
  return mutateTenantWorkspace('demo', userId, (workspace, tenantKey) => {
    const fresh = createInitialWorkspace('demo', tenantKey);
    workspace.profile = fresh.profile;
    workspace.items = fresh.items;
    workspace.customBundles = fresh.customBundles;
    workspace.activities = fresh.activities;
    workspace.dismissedNotificationIds = [];
    workspace.pinHash = undefined;
    return { result: fresh, changed: true };
  });
}

export async function recordActivity(
  mode: TenantMode,
  userId: string,
  action: ActivityLog['action'],
  summary: string
): Promise<void> {
  await mutateTenantWorkspace(mode, userId, (workspace) => {
    appendActivity(workspace, action, summary);
    return { result: undefined, changed: true };
  });
}

export async function dismissNotification(
  mode: TenantMode,
  userId: string,
  notificationId: string
): Promise<void> {
  await mutateTenantWorkspace(mode, userId, (workspace) => {
    if (workspace.dismissedNotificationIds.includes(notificationId)) {
      return { result: undefined, changed: false };
    }
    workspace.dismissedNotificationIds.push(notificationId);
    return { result: undefined, changed: true };
  });
}

/**
 * Sets or clears an scrypt-hashed 4–6 digit Counter Security PIN on the active merchant workspace.
 */
export async function updateWorkspaceSecurityPin(
  mode: TenantMode,
  userId: string,
  pin: string | null
): Promise<boolean> {
  return mutateTenantWorkspace(mode, userId, (workspace) => {
    workspace.pinHash = pin ? hashPassword(pin) : undefined;
    appendActivity(
      workspace,
      'profile_updated',
      pin ? 'Enabled Staff Counter Security PIN protection.' : 'Disabled Staff Counter Security PIN.'
    );
    return { result: Boolean(workspace.pinHash), changed: true };
  });
}

/**
 * Verifies a 4–6 digit Counter Security PIN using timing-safe scrypt comparison.
 */
export async function verifyWorkspaceSecurityPin(
  mode: TenantMode,
  userId: string,
  pin: string
): Promise<{ hasPin: boolean; valid: boolean }> {
  const ws = await getMerchantWorkspace(mode, userId);
  if (!ws.pinHash) {
    return { hasPin: false, valid: true };
  }
  return { hasPin: true, valid: verifyPassword(pin, ws.pinHash) };
}
