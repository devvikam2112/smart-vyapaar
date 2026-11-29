import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

function srgbToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

describe('WCAG 2.1 AA Accessibility & Contrast Invariants', () => {
  it('verifies all core foreground/background palette pairs meet >= 4.5:1 AA contrast', () => {
    expect(contrastRatio('#FFFFFF', '#15803D')).toBeGreaterThanOrEqual(4.5); // Primary emerald CTA
    expect(contrastRatio('#FFFFFF', '#0B2545')).toBeGreaterThanOrEqual(4.5); // Deep navy header/sidebar
    expect(contrastRatio('#065F46', '#D1FAE5')).toBeGreaterThanOrEqual(4.5); // Emerald badge text
    expect(contrastRatio('#0F172A', '#F8FAFC')).toBeGreaterThanOrEqual(4.5); // Body text on surface
    expect(contrastRatio('#334155', '#F1F5F9')).toBeGreaterThanOrEqual(4.5); // Muted label text
  });

  it('enforces skip-link targets, reduced-motion, and focus traps across layout and dialogs', () => {
    const root = path.resolve(import.meta.dirname, '..', '..');
    const css = fs.readFileSync(path.join(root, 'src/app/globals.css'), 'utf8');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('focus-visible');

    for (const rel of [
      'src/components/layout/AppShell.tsx',
      'src/app/privacy/page.tsx',
      'src/app/login/page.tsx',
      'src/app/page.tsx',
    ]) {
      const content = fs.readFileSync(path.join(root, rel), 'utf8');
      expect(content, `${rel} must expose #main-content landmark`).toContain('id="main-content"');
    }

    for (const modalRel of [
      'src/components/inventory/InventoryFormModal.tsx',
      'src/components/inventory/CounterSaleModal.tsx',
      'src/components/layout/PinLockOverlay.tsx',
    ]) {
      const content = fs.readFileSync(path.join(root, modalRel), 'utf8');
      expect(content, `${modalRel} must use keyboard focus trap`).toContain('useFocusTrap');
      expect(content).toContain('aria-modal="true"');
    }

    const tsxFiles: string[] = [];
    const walkTsx = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walkTsx(full);
        else if (entry.name.endsWith('.tsx')) tsxFiles.push(full);
      }
    };
    walkTsx(path.join(root, 'src'));

    for (const file of tsxFiles) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content, `${file} should use AA #15803D instead of #16A34A`).not.toContain('bg-[#16A34A]');
      expect(content, `${file} should use accessible placeholder contrast`).not.toContain(
        'placeholder:text-slate-400'
      );
      expect(content, `${file} should use >=AA text-slate-600 instead of text-slate-500`).not.toContain(
        'text-slate-500'
      );
    }
  });
});
