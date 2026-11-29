import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll } from 'vitest';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'smartvyapaar-vitest-'));
process.env.SMARTVYAPAAR_DATA_DIR = tempDir;

afterAll(() => {
  try {
    fs.rmSync(tempDir, { recursive: true, force: true });
  } catch {
    // Ignore Windows handle release race
  }
});
