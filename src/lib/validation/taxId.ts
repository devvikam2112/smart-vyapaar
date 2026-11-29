export interface TaxVerificationResult {
  valid: boolean;
  type: 'gstin' | 'pan';
  normalized: string;
  stateCode?: string;
  stateName?: string;
  extractedPan?: string;
  entityType?: string;
  checksumValid?: boolean;
  message: string;
}

const GST_STATE_CODES: Record<string, string> = {
  '01': 'Jammu & Kashmir',
  '02': 'Himachal Pradesh',
  '03': 'Punjab',
  '04': 'Chandigarh',
  '05': 'Uttarakhand',
  '06': 'Haryana',
  '07': 'Delhi',
  '08': 'Rajasthan',
  '09': 'Uttar Pradesh',
  '10': 'Bihar',
  '11': 'Sikkim',
  '12': 'Arunachal Pradesh',
  '13': 'Nagaland',
  '14': 'Manipur',
  '15': 'Mizoram',
  '16': 'Tripura',
  '17': 'Meghalaya',
  '18': 'Assam',
  '19': 'West Bengal',
  '20': 'Jharkhand',
  '21': 'Odisha',
  '22': 'Chhattisgarh',
  '23': 'Madhya Pradesh',
  '24': 'Gujarat',
  '26': 'Dadra & Nagar Haveli and Daman & Diu',
  '27': 'Maharashtra',
  '29': 'Karnataka',
  '30': 'Goa',
  '31': 'Lakshadweep',
  '32': 'Kerala',
  '33': 'Tamil Nadu',
  '34': 'Puducherry',
  '35': 'Andaman & Nicobar Islands',
  '36': 'Telangana',
  '37': 'Andhra Pradesh',
  '38': 'Ladakh',
};

const PAN_ENTITY_TYPES: Record<string, string> = {
  P: 'Individual / Sole Proprietor',
  C: 'Private / Public Company',
  H: 'Hindu Undivided Family (HUF)',
  F: 'Partnership Firm / LLP',
  A: 'Association of Persons (AOP)',
  T: 'Trust',
  B: 'Body of Individuals (BOI)',
  L: 'Local Authority',
  J: 'Artificial Juridical Person',
  G: 'Government',
};

const GSTIN_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

/**
 * Computes the official GSTIN 15th-character Mod-36 checksum digit.
 */
export function computeGstinCheckDigit(first14: string): string {
  let factor = 2;
  let sum = 0;
  const mod = GSTIN_CHARS.length; // 36

  for (let i = first14.length - 1; i >= 0; i -= 1) {
    const codePoint = GSTIN_CHARS.indexOf(first14[i]);
    if (codePoint === -1) return '';
    let addend = factor * codePoint;
    factor = factor === 2 ? 1 : 2;
    addend = Math.floor(addend / mod) + (addend % mod);
    sum += addend;
  }

  const remainder = sum % mod;
  const checkCodePoint = (mod - remainder) % mod;
  return GSTIN_CHARS[checkCodePoint];
}

export function verifyPAN(rawPan: string): TaxVerificationResult {
  const normalized = (rawPan || '').trim().toUpperCase();
  if (!PAN_REGEX.test(normalized)) {
    return {
      valid: false,
      type: 'pan',
      normalized,
      message: 'Invalid PAN number. Please enter a valid 10-character PAN.',
    };
  }

  const entityCode = normalized[3];
  const entityType = PAN_ENTITY_TYPES[entityCode];
  if (!entityType) {
    return {
      valid: false,
      type: 'pan',
      normalized,
      message: 'Invalid PAN number. Please enter a valid 10-character PAN.',
    };
  }

  return {
    valid: true,
    type: 'pan',
    normalized,
    entityType,
    message: `Verified PAN • ${entityType}`,
  };
}

export function verifyGSTIN(rawGstin: string): TaxVerificationResult {
  const normalized = (rawGstin || '').trim().toUpperCase();
  if (!GSTIN_REGEX.test(normalized)) {
    return {
      valid: false,
      type: 'gstin',
      normalized,
      checksumValid: false,
      message: 'Invalid GSTIN number. Please enter a valid 15-character GSTIN.',
    };
  }

  const stateCode = normalized.slice(0, 2);
  const stateName = GST_STATE_CODES[stateCode];
  if (!stateName) {
    return {
      valid: false,
      type: 'gstin',
      normalized,
      stateCode,
      checksumValid: false,
      message: 'Invalid GSTIN number. Please enter a valid 15-character GSTIN.',
    };
  }

  const embeddedPan = normalized.slice(2, 12);
  const panCheck = verifyPAN(embeddedPan);
  if (!panCheck.valid) {
    return {
      valid: false,
      type: 'gstin',
      normalized,
      stateCode,
      stateName,
      extractedPan: embeddedPan,
      checksumValid: false,
      message: 'Invalid GSTIN number. Please enter a valid 15-character GSTIN.',
    };
  }

  const expectedCheckDigit = computeGstinCheckDigit(normalized.slice(0, 14));
  const actualCheckDigit = normalized[14];
  if (expectedCheckDigit !== actualCheckDigit) {
    return {
      valid: false,
      type: 'gstin',
      normalized,
      stateCode,
      stateName,
      extractedPan: embeddedPan,
      entityType: panCheck.entityType,
      checksumValid: false,
      message: 'Invalid GSTIN number. Please check and enter a valid 15-character GSTIN.',
    };
  }

  return {
    valid: true,
    type: 'gstin',
    normalized,
    stateCode,
    stateName,
    extractedPan: embeddedPan,
    entityType: panCheck.entityType,
    checksumValid: true,
    message: `Verified GSTIN (${stateName} - ${stateCode}) • ${panCheck.entityType}`,
  };
}

export function verifyTaxIdentifier(type: 'gstin' | 'pan', value: string): TaxVerificationResult {
  return type === 'gstin' ? verifyGSTIN(value) : verifyPAN(value);
}
