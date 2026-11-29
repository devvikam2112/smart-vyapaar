import { describe, expect, it } from 'vitest';
import {
  computeGstinCheckDigit,
  verifyGSTIN,
  verifyPAN,
} from '@/lib/validation/taxId';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import {
  addCustomBundle,
  authenticateLocalMerchant,
  deleteCustomBundle,
  getMerchantWorkspace,
  registerLocalMerchant,
} from '@/lib/db/repository';

describe('GSTIN / PAN Verification & Local Store Authentication', () => {
  it('verifies GSTIN using official Mod-36 checksum and extracts state & PAN', () => {
    const prefix14 = '27AABCU9603R1Z';
    const checkDigit = computeGstinCheckDigit(prefix14);
    const validGstin = `${prefix14}${checkDigit}`;

    const ok = verifyGSTIN(validGstin);
    expect(ok.valid).toBe(true);
    expect(ok.stateCode).toBe('27');
    expect(ok.stateName).toBe('Maharashtra');
    expect(ok.extractedPan).toBe('AABCU9603R');
    expect(ok.checksumValid).toBe(true);

    // Tamper check digit
    const wrongDigit = checkDigit === 'A' ? 'B' : 'A';
    const bad = verifyGSTIN(`${prefix14}${wrongDigit}`);
    expect(bad.valid).toBe(false);
    expect(bad.checksumValid).toBe(false);

    // Invalid state code
    expect(verifyGSTIN(`99AABCU9603R1Z${computeGstinCheckDigit('99AABCU9603R1Z')}`).valid).toBe(
      false
    );
  });

  it('validates PAN format and decodes entity type', () => {
    const pan = verifyPAN('aabps4821k');
    expect(pan.valid).toBe(true);
    expect(pan.normalized).toBe('AABPS4821K');
    expect(pan.entityType).toContain('Individual');

    expect(verifyPAN('BADPAN123').valid).toBe(false);
    expect(verifyPAN('ABCZ12345K').valid).toBe(false);
  });

  it('hashes and verifies passwords with scrypt', () => {
    const hash = hashPassword('MyShopSecret#2026');
    expect(hash).not.toContain('MyShopSecret');
    expect(verifyPassword('MyShopSecret#2026', hash)).toBe(true);
    expect(verifyPassword('wrong-password', hash)).toBe(false);
  });

  it('registers & authenticates local merchant and creates custom bundles in demo/local isolation', async () => {
    const email = `merchant.${Date.now()}@smartvyapaar.in`;
    const reg = await registerLocalMerchant({
      ownerName: 'Vikram Joshi',
      businessName: 'Joshi Provision Store',
      businessCategory: 'Grocery & Kirana',
      shopLocation: 'Kothrud, Pune',
      email,
      password: 'StrongPassword99',
      taxIdType: 'pan',
      taxIdValue: 'AABPJ9921P',
    });

    expect(reg.profile.taxIdVerified).toBe(true);
    expect(reg.profile.pan).toBe('AABPJ9921P');

    const authOk = await authenticateLocalMerchant(email, 'StrongPassword99');
    expect(authOk?.id).toBe(reg.user.id);

    const authFail = await authenticateLocalMerchant(email, 'WrongPass');
    expect(authFail).toBeNull();

    // Custom bundle creation in isolated demo workspace
    const demoId = `demo-bundle-test-${Date.now()}`;
    const ws = await getMerchantWorkspace('demo', demoId);
    const bundle = await addCustomBundle('demo', demoId, {
      title: 'My Custom Tea + Biscuits Deal',
      itemIds: [ws.items[0].id, ws.items[1].id],
      discountPercent: 15,
    });
    expect(bundle.bundlePrice).toBeLessThan(bundle.originalTotal);

    const deleted = await deleteCustomBundle('demo', demoId, bundle.id);
    expect(deleted).toBe(true);
  });
});
