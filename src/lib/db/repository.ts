import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { get as blobGet, put as blobPut } from '@vercel/blob';
import { JWT } from 'google-auth-library';
import { envConfig, isFirestoreConfigured } from '@/lib/config/env';
import {
  createDemoActivities,
  createDemoCustomBundles,
  createDemoInventory,
  createDemoProfile,
} from '@/lib/db/demoSeed';
import { runDeterministicTriage } from '@/lib/triage/engine';
import { formatIndianDate } from '@/lib/format/indian';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { verifyGSTIN, verifyPAN } from '@/lib/validation/taxId';
import type {
  ActivityLog,
  BusinessCategory,
  CustomBundle,
  InventoryItem,
  MerchantProfile,
  NotificationItem,
} from '@/lib/types/domain';
import type { ValidatedInventoryInput } from '@/lib/validation/inventory';

export type TenantMode = 'google' | 'local' | 'demo';

interface LocalUserAccount {
  id: string;
  email: string;
  ownerName: string;
  passwordHash: string;
  createdAt: string;
}

interface TenantWorkspace {
  profile: MerchantProfile;
  items: InventoryItem[];
  customBundles: CustomBundle[];
  activities: ActivityLog[];
  dismissedNotificationIds: string[];
}

interface LocalDatabaseSchema {
  users?: Record<string, LocalUserAccount>;
  tenants: Record<string, TenantWorkspace>;
}

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'smart-vyapaar-data')
  : path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'smartvyapaar-store.json');

function isVercelBlobConfigured(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN || (process.env.VERCEL && process.env.BLOB_STORE_ID)
  );
}

function getUserBlobPath(emailKey: string): string {
  const hash = crypto.createHash('sha256').update(emailKey).digest('hex');
  return `smartvyapaar/users/${hash}.json`;
}

function getTenantBlobPath(tenantKey: string): string {
  return `smartvyapaar/tenants/${tenantKey}.json`;
}

async function blobReadJson<T>(pathname: string): Promise<T | null> {
  try {
    const res = await blobGet(pathname, { access: 'private', useCache: false });
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    const raw = await new Response(res.stream).text();
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function blobWriteJson(pathname: string, value: unknown): Promise<void> {
  await blobPut(pathname, JSON.stringify(value, null, 2), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
  });
}

let writeLock: Promise<void> = Promise.resolve();

function withFileLock<T>(task: () => Promise<T>): Promise<T> {
  const next = writeLock.then(task, task);
  writeLock = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function readLocalDb(): Promise<LocalDatabaseSchema> {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as LocalDatabaseSchema;
    if (parsed && typeof parsed.tenants === 'object') {
      return { users: parsed.users ?? {}, tenants: parsed.tenants };
    }
  } catch {
    // First-run file creation
  }
  return { users: {}, tenants: {} };
}

async function writeLocalDb(db: LocalDatabaseSchema): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempPath = `${DATA_FILE}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  const serialized = JSON.stringify(db, null, 2);
  await fs.writeFile(tempPath, serialized, 'utf8');

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await fs.rename(tempPath, DATA_FILE);
      return;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if ((code === 'EPERM' || code === 'EBUSY' || code === 'EACCES') && attempt < 4) {
        await new Promise((resolve) => setTimeout(resolve, 25 * (attempt + 1)));
        continue;
      }
      await fs.unlink(tempPath).catch(() => undefined);
      if (code === 'EPERM' || code === 'EBUSY') {
        await fs.writeFile(DATA_FILE, serialized, 'utf8');
        return;
      }
      throw err;
    }
  }
}

/**
 * Generates strict tenant key so demo data, local accounts, and Google merchant records never collide.
 */
export function getTenantStorageKey(mode: TenantMode, userId: string): string {
  const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${mode}__${safeId}`;
}

function createDefaultPrivateWorkspace(
  tenantKey: string,
  userHints?: { name?: string; email?: string }
): TenantWorkspace {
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

async function getFirestoreToken(): Promise<string> {
  const client = new JWT({
    email: envConfig.firebaseClientEmail,
    key: envConfig.firebasePrivateKey,
    scopes: ['https://www.googleapis.com/auth/datastore'],
  });
  const tokenRes = await client.authorize();
  if (!tokenRes.access_token) {
    throw new Error('Failed to obtain Firestore access token.');
  }
  return tokenRes.access_token;
}

async function loadFromFirestore(tenantKey: string): Promise<TenantWorkspace | null> {
  try {
    const token = await getFirestoreToken();
    const url = `https://firestore.googleapis.com/v1/projects/${envConfig.firebaseProjectId}/databases/(default)/documents/merchants/${encodeURIComponent(
      tenantKey
    )}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Firestore read failed: ${res.status}`);
    const doc = (await res.json()) as {
      fields?: { payloadJson?: { stringValue?: string } };
    };
    const rawJson = doc.fields?.payloadJson?.stringValue;
    if (!rawJson) return null;
    const parsed = JSON.parse(rawJson) as TenantWorkspace;
    return { ...parsed, customBundles: parsed.customBundles ?? [] };
  } catch (err) {
    console.warn('[Firestore fallback to local store]', (err as Error).message);
    return null;
  }
}

async function saveToFirestore(tenantKey: string, workspace: TenantWorkspace): Promise<boolean> {
  try {
    const token = await getFirestoreToken();
    const url = `https://firestore.googleapis.com/v1/projects/${envConfig.firebaseProjectId}/databases/(default)/documents/merchants/${encodeURIComponent(
      tenantKey
    )}`;
    const res = await fetch(url, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fields: {
          payloadJson: { stringValue: JSON.stringify(workspace) },
          updatedAt: { stringValue: new Date().toISOString() },
        },
      }),
    });
    return res.ok;
  } catch (err) {
    console.warn('[Firestore write fallback]', (err as Error).message);
    return false;
  }
}

export async function registerLocalMerchant(input: {
  ownerName: string;
  businessName: string;
  businessCategory: BusinessCategory;
  shopLocation: string;
  email: string;
  password: string;
  taxIdType: 'gstin' | 'pan';
  taxIdValue: string;
}): Promise<{ user: LocalUserAccount; profile: MerchantProfile }> {
  const emailKey = input.email.trim().toLowerCase();
  const taxCheck =
    input.taxIdType === 'gstin' ? verifyGSTIN(input.taxIdValue) : verifyPAN(input.taxIdValue);

  if (isVercelBlobConfigured()) {
    const existing = await blobReadJson<LocalUserAccount>(getUserBlobPath(emailKey));
    if (existing) {
      throw new Error('EMAIL_ALREADY_REGISTERED');
    }

    const userId = `loc-${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();
    const user: LocalUserAccount = {
      id: userId,
      email: emailKey,
      ownerName: input.ownerName,
      passwordHash: hashPassword(input.password),
      createdAt: now,
    };

    const tenantKey = getTenantStorageKey('local', userId);
    const profile: MerchantProfile = {
      id: tenantKey,
      businessName: input.businessName,
      businessCategory: input.businessCategory,
      ownerName: input.ownerName,
      shopLocation: input.shopLocation,
      preferredLanguage: 'en',
      currency: 'INR',
      email: emailKey,
      taxIdType: input.taxIdType,
      gstin: input.taxIdType === 'gstin' ? taxCheck.normalized : undefined,
      pan: input.taxIdType === 'pan' ? taxCheck.normalized : taxCheck.extractedPan,
      taxIdVerified: taxCheck.valid,
      taxIdDetails: taxCheck.message,
      updatedAt: now,
    };

    const workspace: TenantWorkspace = {
      profile,
      items: [],
      customBundles: [],
      activities: [
        {
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          action: 'profile_updated',
          summary: `Registered store "${profile.businessName}" (${taxCheck.type.toUpperCase()} verified).`,
          timestamp: now,
        },
      ],
      dismissedNotificationIds: [],
    };

    await Promise.all([
      blobWriteJson(getUserBlobPath(emailKey), user),
      blobWriteJson(getTenantBlobPath(tenantKey), workspace),
    ]);
    return { user, profile };
  }

  return withFileLock(async () => {
    const db = await readLocalDb();
    db.users = db.users ?? {};

    const existing = Object.values(db.users).find((u) => u.email === emailKey);
    if (existing) {
      throw new Error('EMAIL_ALREADY_REGISTERED');
    }

    const userId = `loc-${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();
    const user: LocalUserAccount = {
      id: userId,
      email: emailKey,
      ownerName: input.ownerName,
      passwordHash: hashPassword(input.password),
      createdAt: now,
    };

    const tenantKey = getTenantStorageKey('local', userId);
    const profile: MerchantProfile = {
      id: tenantKey,
      businessName: input.businessName,
      businessCategory: input.businessCategory,
      ownerName: input.ownerName,
      shopLocation: input.shopLocation,
      preferredLanguage: 'en',
      currency: 'INR',
      email: emailKey,
      taxIdType: input.taxIdType,
      gstin: input.taxIdType === 'gstin' ? taxCheck.normalized : undefined,
      pan: input.taxIdType === 'pan' ? taxCheck.normalized : taxCheck.extractedPan,
      taxIdVerified: taxCheck.valid,
      taxIdDetails: taxCheck.message,
      updatedAt: now,
    };

    db.users[userId] = user;
    db.tenants[tenantKey] = {
      profile,
      items: [],
      customBundles: [],
      activities: [
        {
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          action: 'profile_updated',
          summary: `Registered store "${profile.businessName}" (${taxCheck.type.toUpperCase()} verified).`,
          timestamp: now,
        },
      ],
      dismissedNotificationIds: [],
    };

    await writeLocalDb(db);
    return { user, profile };
  });
}

export async function authenticateLocalMerchant(
  email: string,
  password: string
): Promise<LocalUserAccount | null> {
  const emailKey = email.trim().toLowerCase();
  if (isVercelBlobConfigured()) {
    const user = await blobReadJson<LocalUserAccount>(getUserBlobPath(emailKey));
    if (!user) return null;
    if (!verifyPassword(password, user.passwordHash)) return null;
    return user;
  }

  const db = await readLocalDb();
  const user = Object.values(db.users ?? {}).find((u) => u.email === emailKey);
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  return user;
}

async function ensureTenantWorkspace(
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
      workspace =
        mode === 'demo'
          ? {
              profile: createDemoProfile(tenantKey),
              items: createDemoInventory(),
              customBundles: createDemoCustomBundles(),
              activities: createDemoActivities(),
              dismissedNotificationIds: [],
            }
          : createDefaultPrivateWorkspace(tenantKey, userHints);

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
      workspace =
        mode === 'demo'
          ? {
              profile: createDemoProfile(tenantKey),
              items: createDemoInventory(),
              customBundles: createDemoCustomBundles(),
              activities: createDemoActivities(),
              dismissedNotificationIds: [],
            }
          : createDefaultPrivateWorkspace(tenantKey, userHints);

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

async function persistWorkspace(
  mode: TenantMode,
  tenantKey: string,
  workspace: TenantWorkspace
): Promise<void> {
  if (isVercelBlobConfigured()) {
    await blobWriteJson(getTenantBlobPath(tenantKey), workspace);
  } else {
    await withFileLock(async () => {
      const db = await readLocalDb();
      db.tenants[tenantKey] = workspace;
      await writeLocalDb(db);
    });
  }

  if (mode === 'google' && isFirestoreConfigured()) {
    await saveToFirestore(tenantKey, workspace);
  }
}

export async function getMerchantWorkspace(
  mode: TenantMode,
  userId: string,
  userHints?: { name?: string; email?: string }
) {
  const { workspace } = await ensureTenantWorkspace(mode, userId, userHints);
  return workspace;
}

export async function updateMerchantProfile(
  mode: TenantMode,
  userId: string,
  profilePatch: Omit<MerchantProfile, 'id' | 'updatedAt' | 'email' | 'taxIdVerified' | 'taxIdDetails'>
): Promise<MerchantProfile> {
  const { tenantKey, workspace } = await ensureTenantWorkspace(mode, userId);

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

  workspace.profile = {
    ...workspace.profile,
    ...profilePatch,
    gstin: normalizedGstin,
    pan: normalizedPan,
    taxIdVerified,
    taxIdDetails,
    id: tenantKey,
    updatedAt: new Date().toISOString(),
  };

  workspace.activities.unshift({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    action: 'profile_updated',
    summary: `Updated business profile for ${workspace.profile.businessName}.`,
    timestamp: new Date().toISOString(),
  });
  workspace.activities = workspace.activities.slice(0, 25);
  await persistWorkspace(mode, tenantKey, workspace);
  return workspace.profile;
}

export async function addInventoryItem(
  mode: TenantMode,
  userId: string,
  input: ValidatedInventoryInput
): Promise<InventoryItem> {
  const { tenantKey, workspace } = await ensureTenantWorkspace(mode, userId);
  const now = new Date().toISOString();
  const item: InventoryItem = {
    id: `item-${crypto.randomUUID().slice(0, 8)}`,
    ...input,
    createdAt: now,
    updatedAt: now,
  };
  workspace.items.unshift(item);
  workspace.activities.unshift({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    action: 'added',
    summary: `Added "${item.name}" (${item.quantity} units @ ₹${item.unitPrice}).`,
    timestamp: now,
  });
  workspace.activities = workspace.activities.slice(0, 25);
  await persistWorkspace(mode, tenantKey, workspace);
  return item;
}

export async function addBulkInventoryItems(
  mode: TenantMode,
  userId: string,
  inputs: ValidatedInventoryInput[]
): Promise<InventoryItem[]> {
  const { tenantKey, workspace } = await ensureTenantWorkspace(mode, userId);
  const now = new Date().toISOString();
  const created: InventoryItem[] = inputs.map((input) => ({
    id: `item-${crypto.randomUUID().slice(0, 8)}`,
    ...input,
    createdAt: now,
    updatedAt: now,
  }));

  workspace.items.unshift(...created);
  workspace.activities.unshift({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    action: 'imported',
    summary: `Bulk imported ${created.length} product(s) into inventory.`,
    timestamp: now,
  });
  workspace.activities = workspace.activities.slice(0, 25);
  await persistWorkspace(mode, tenantKey, workspace);
  return created;
}

export async function updateInventoryItem(
  mode: TenantMode,
  userId: string,
  itemId: string,
  input: ValidatedInventoryInput
): Promise<InventoryItem | null> {
  const { tenantKey, workspace } = await ensureTenantWorkspace(mode, userId);
  const index = workspace.items.findIndex((i) => i.id === itemId);
  if (index === -1) return null;

  const existing = workspace.items[index];
  const updated: InventoryItem = {
    ...existing,
    ...input,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };

  workspace.items[index] = updated;
  workspace.activities.unshift({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    action: 'updated',
    summary: `Updated "${updated.name}" (Qty: ${updated.quantity}, ₹${updated.unitPrice}).`,
    timestamp: updated.updatedAt,
  });
  workspace.activities = workspace.activities.slice(0, 25);
  await persistWorkspace(mode, tenantKey, workspace);
  return updated;
}

export async function adjustInventoryStock(
  mode: TenantMode,
  userId: string,
  itemId: string,
  action: 'sell' | 'restock',
  amount: number
): Promise<{ item?: InventoryItem; error?: string; status?: number }> {
  const { tenantKey, workspace } = await ensureTenantWorkspace(mode, userId);
  const index = workspace.items.findIndex((i) => i.id === itemId);
  if (index === -1) {
    return { error: 'Inventory item not found.', status: 404 };
  }

  const existing = workspace.items[index];
  if (action === 'sell' && amount > existing.quantity) {
    return {
      error: `Cannot sell ${amount} unit(s) — only ${existing.quantity} unit(s) currently on shelf.`,
      status: 400,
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
  workspace.activities.unshift({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    action: 'updated',
    summary:
      action === 'sell'
        ? `Sold ${amount} unit(s) of "${updated.name}" (${nextQuantity} left${hitLowStock ? ' • Low Stock triggered' : ''}).`
        : `Restocked +${amount} unit(s) of "${updated.name}" (${nextQuantity} in stock).`,
    timestamp: now,
  });
  workspace.activities = workspace.activities.slice(0, 25);
  await persistWorkspace(mode, tenantKey, workspace);

  return { item: updated };
}

export async function deleteInventoryItem(
  mode: TenantMode,
  userId: string,
  itemId: string
): Promise<boolean> {
  const { tenantKey, workspace } = await ensureTenantWorkspace(mode, userId);
  const target = workspace.items.find((i) => i.id === itemId);
  if (!target) return false;

  workspace.items = workspace.items.filter((i) => i.id !== itemId);
  workspace.activities.unshift({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    action: 'deleted',
    summary: `Removed "${target.name}" from inventory.`,
    timestamp: new Date().toISOString(),
  });
  workspace.activities = workspace.activities.slice(0, 25);
  await persistWorkspace(mode, tenantKey, workspace);
  return true;
}

export async function addCustomBundle(
  mode: TenantMode,
  userId: string,
  input: { title: string; itemIds: string[]; discountPercent: number }
): Promise<CustomBundle> {
  const { tenantKey, workspace } = await ensureTenantWorkspace(mode, userId);
  const selectedItems = input.itemIds
    .map((id) => workspace.items.find((i) => i.id === id))
    .filter((x): x is InventoryItem => Boolean(x));

  if (selectedItems.length < 2) {
    throw new Error('At least 2 valid inventory items are required for a custom bundle.');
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
  workspace.activities.unshift({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    action: 'promo_created',
    summary: `Created custom bundle "${bundle.title}" (${bundle.discountPercent}% OFF).`,
    timestamp: bundle.createdAt,
  });
  workspace.activities = workspace.activities.slice(0, 25);
  await persistWorkspace(mode, tenantKey, workspace);
  return bundle;
}

export async function deleteCustomBundle(
  mode: TenantMode,
  userId: string,
  bundleId: string
): Promise<boolean> {
  const { tenantKey, workspace } = await ensureTenantWorkspace(mode, userId);
  const before = workspace.customBundles.length;
  workspace.customBundles = workspace.customBundles.filter((b) => b.id !== bundleId);
  if (workspace.customBundles.length === before) return false;
  await persistWorkspace(mode, tenantKey, workspace);
  return true;
}

export async function resetDemoWorkspace(userId: string): Promise<TenantWorkspace> {
  const tenantKey = getTenantStorageKey('demo', userId);
  const fresh: TenantWorkspace = {
    profile: createDemoProfile(tenantKey),
    items: createDemoInventory(),
    customBundles: createDemoCustomBundles(),
    activities: createDemoActivities(),
    dismissedNotificationIds: [],
  };
  await persistWorkspace('demo', tenantKey, fresh);
  return fresh;
}

export async function recordActivity(
  mode: TenantMode,
  userId: string,
  action: ActivityLog['action'],
  summary: string
): Promise<void> {
  const { tenantKey, workspace } = await ensureTenantWorkspace(mode, userId);
  workspace.activities.unshift({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    action,
    summary,
    timestamp: new Date().toISOString(),
  });
  workspace.activities = workspace.activities.slice(0, 25);
  await persistWorkspace(mode, tenantKey, workspace);
}

export async function dismissNotification(
  mode: TenantMode,
  userId: string,
  notificationId: string
): Promise<void> {
  const { tenantKey, workspace } = await ensureTenantWorkspace(mode, userId);
  if (!workspace.dismissedNotificationIds.includes(notificationId)) {
    workspace.dismissedNotificationIds.push(notificationId);
    await persistWorkspace(mode, tenantKey, workspace);
  }
}

export function buildLiveNotifications(
  items: InventoryItem[],
  activities: ActivityLog[],
  dismissedIds: string[] = []
): NotificationItem[] {
  const triage = runDeterministicTriage(items);
  const alerts: NotificationItem[] = [];
  const dismissed = new Set(dismissedIds);

  for (const c of triage.urgentClearance) {
    const id = `notif-clr-${c.itemId}`;
    alerts.push({
      id,
      title:
        c.daysUntilExpiry !== null && c.daysUntilExpiry <= 7
          ? `Expiry Alert: ${c.itemName}`
          : `Overstock Alert: ${c.itemName}`,
      message: `${c.reasons[0]} Suggested ${c.suggestedDiscountPercent}% promo.`,
      severity: c.priority === 'critical' ? 'critical' : 'warning',
      category: c.daysUntilExpiry !== null && c.daysUntilExpiry <= 14 ? 'expiry' : 'overstock',
      read: dismissed.has(id),
      createdAt: triage.generatedAt,
      actionHref: `/promos?itemId=${encodeURIComponent(c.itemId)}`,
    });
  }

  for (const r of triage.restockAlerts) {
    const id = `notif-rst-${r.itemId}`;
    alerts.push({
      id,
      title: `Restock Needed: ${r.itemName}`,
      message: `${r.explanation} Order ~${r.recommendedReorderQty} units.`,
      severity: r.priority === 'critical' ? 'critical' : 'warning',
      category: 'stock',
      read: dismissed.has(id),
      createdAt: triage.generatedAt,
      actionHref: '/intelligence',
    });
  }

  if (triage.smartBundling.length > 0) {
    const id = 'notif-bundle-ready';
    alerts.push({
      id,
      title: `${triage.smartBundling.length} Smart Bundle Offer(s) Ready`,
      message: `Boost counter sales with "${triage.smartBundling[0].title}".`,
      severity: 'info',
      category: 'promo',
      read: dismissed.has(id),
      createdAt: triage.generatedAt,
      actionHref: '/promos',
    });
  }

  const latestAct = activities[0];
  if (latestAct) {
    const id = `notif-act-${latestAct.id}`;
    alerts.push({
      id,
      title: 'Latest Store Activity',
      message: `${latestAct.summary} (${formatIndianDate(latestAct.timestamp.slice(0, 10))})`,
      severity: 'success',
      category: 'activity',
      read: dismissed.has(id),
      createdAt: latestAct.timestamp,
      actionHref: '/inventory',
    });
  }

  return alerts;
}
