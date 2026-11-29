import crypto from 'node:crypto';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import {
  blobReadJson,
  blobWriteJson,
  getTenantBlobPath,
  getUserBlobPath,
  isVercelBlobConfigured,
} from '@/lib/db/blobStore';
import {
  readLocalDb,
  type LocalUserAccount,
  type TenantWorkspace,
  withFileLock,
  writeLocalDb,
} from '@/lib/db/localStore';
import type { BusinessCategory, MerchantProfile } from '@/lib/types/domain';
import { verifyGSTIN, verifyPAN } from '@/lib/validation/taxId';

export type TenantMode = 'google' | 'local' | 'demo';

/**
 * Generates a strict tenant key so demo sandboxes, local accounts, and Google accounts stay isolated.
 */
export function getTenantStorageKey(mode: TenantMode, userId: string): string {
  const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${mode}__${safeId}`;
}

function buildRegisteredMerchantRecords(input: {
  ownerName: string;
  businessName: string;
  businessCategory: BusinessCategory;
  shopLocation: string;
  email: string;
  password: string;
  taxIdType: 'gstin' | 'pan';
  taxIdValue: string;
}): {
  user: LocalUserAccount;
  profile: MerchantProfile;
  workspace: TenantWorkspace;
  tenantKey: string;
} {
  const emailKey = input.email.trim().toLowerCase();
  const taxCheck =
    input.taxIdType === 'gstin' ? verifyGSTIN(input.taxIdValue) : verifyPAN(input.taxIdValue);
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

  return { user, profile, workspace, tenantKey };
}

/**
 * Registers a local merchant account with scrypt password hashing and verified GSTIN/PAN metadata.
 */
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

  if (isVercelBlobConfigured()) {
    const existing = await blobReadJson<LocalUserAccount>(getUserBlobPath(emailKey));
    if (existing) throw new Error('EMAIL_ALREADY_REGISTERED');
    const { user, profile, workspace, tenantKey } = buildRegisteredMerchantRecords(input);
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
    if (existing) throw new Error('EMAIL_ALREADY_REGISTERED');

    const { user, profile, workspace, tenantKey } = buildRegisteredMerchantRecords(input);
    db.users[user.id] = user;
    db.tenants[tenantKey] = workspace;
    await writeLocalDb(db);
    return { user, profile };
  });
}

/**
 * Verifies local merchant email & password using timing-safe scrypt hash verification.
 */
export async function authenticateLocalMerchant(
  email: string,
  password: string
): Promise<LocalUserAccount | null> {
  const emailKey = email.trim().toLowerCase();
  if (isVercelBlobConfigured()) {
    const user = await blobReadJson<LocalUserAccount>(getUserBlobPath(emailKey));
    if (!user || !verifyPassword(password, user.passwordHash)) return null;
    return user;
  }

  return withFileLock(async () => {
    const db = await readLocalDb();
    const user = Object.values(db.users ?? {}).find((u) => u.email === emailKey);
    if (!user || !verifyPassword(password, user.passwordHash)) return null;
    return user;
  });
}
