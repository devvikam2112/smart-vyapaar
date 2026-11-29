import fs from 'node:fs/promises';
import path from 'node:path';
import { envConfig } from '@/lib/config/env';
import type {
  ActivityLog,
  CustomBundle,
  InventoryItem,
  MerchantProfile,
} from '@/lib/types/domain';

export interface LocalUserAccount {
  id: string;
  email: string;
  ownerName: string;
  passwordHash: string;
  createdAt: string;
}

export interface TenantWorkspace {
  profile: MerchantProfile;
  items: InventoryItem[];
  customBundles: CustomBundle[];
  activities: ActivityLog[];
  dismissedNotificationIds: string[];
  pinHash?: string;
}

export interface LocalDatabaseSchema {
  users?: Record<string, LocalUserAccount>;
  tenants: Record<string, TenantWorkspace>;
}

const MAX_DEMO_TENANTS = 60;

let writeLock: Promise<void> = Promise.resolve();
let cachedSnapshot: {
  filePath: string;
  mtimeMs: number;
  size: number;
  db: LocalDatabaseSchema;
} | null = null;

function getDataFilePath(): string {
  return path.join(envConfig.dataDir, 'smartvyapaar-store.json');
}

/**
 * Serializes local database read-modify-write sequences within the process to eliminate lost updates.
 */
export function withFileLock<T>(task: () => Promise<T>): Promise<T> {
  const next = writeLock.then(task, task);
  writeLock = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

/**
 * Clears cached store snapshot (for deterministic test isolation when swapping directories).
 */
export function clearLocalStoreCacheForTests(): void {
  cachedSnapshot = null;
}

/**
 * Reads the persisted JSON store with file mtime+size caching to eliminate redundant disk parses.
 */
export async function readLocalDb(): Promise<LocalDatabaseSchema> {
  const filePath = getDataFilePath();
  try {
    const stat = await fs.stat(filePath);
    if (
      cachedSnapshot &&
      cachedSnapshot.filePath === filePath &&
      cachedSnapshot.mtimeMs === stat.mtimeMs &&
      cachedSnapshot.size === stat.size
    ) {
      return structuredClone(cachedSnapshot.db);
    }

    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as LocalDatabaseSchema;
    if (parsed && typeof parsed.tenants === 'object') {
      const normalized: LocalDatabaseSchema = {
        users: parsed.users ?? {},
        tenants: parsed.tenants,
      };
      cachedSnapshot = {
        filePath,
        mtimeMs: stat.mtimeMs,
        size: stat.size,
        db: structuredClone(normalized),
      };
      return normalized;
    }
  } catch {
    // First-run file creation or fresh test directory
  }
  return { users: {}, tenants: {} };
}

/**
 * Atomically writes compact JSON to disk, evicts overflow demo sandboxes, and refreshes mtime cache.
 */
export async function writeLocalDb(db: LocalDatabaseSchema): Promise<void> {
  const dataDir = envConfig.dataDir;
  const filePath = getDataFilePath();

  const demoKeys = Object.keys(db.tenants).filter((k) => k.startsWith('demo__'));
  if (demoKeys.length > MAX_DEMO_TENANTS) {
    demoKeys.sort((a, b) => {
      const aTime = db.tenants[a]?.profile.updatedAt || '';
      const bTime = db.tenants[b]?.profile.updatedAt || '';
      return aTime.localeCompare(bTime);
    });
    for (const staleKey of demoKeys.slice(0, demoKeys.length - MAX_DEMO_TENANTS)) {
      delete db.tenants[staleKey];
    }
  }

  await fs.mkdir(dataDir, { recursive: true });
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  const serialized = JSON.stringify(db);
  await fs.writeFile(tempPath, serialized, 'utf8');

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await fs.rename(tempPath, filePath);
      const stat = await fs.stat(filePath).catch(() => null);
      if (stat) {
        cachedSnapshot = {
          filePath,
          mtimeMs: stat.mtimeMs,
          size: stat.size,
          db: structuredClone(db),
        };
      }
      return;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if ((code === 'EPERM' || code === 'EBUSY' || code === 'EACCES') && attempt < 4) {
        await new Promise((resolve) => setTimeout(resolve, 25 * (attempt + 1)));
        continue;
      }
      await fs.unlink(tempPath).catch(() => undefined);
      if (code === 'EPERM' || code === 'EBUSY') {
        await fs.writeFile(filePath, serialized, 'utf8');
        cachedSnapshot = null;
        return;
      }
      throw err;
    }
  }
}
