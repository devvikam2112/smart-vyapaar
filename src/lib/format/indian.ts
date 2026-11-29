const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

const inrCompactFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatINR(amount: number, compactDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return compactDecimals ? inrCompactFormatter.format(safe) : inrFormatter.format(safe);
}

export function formatIndianNumber(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-IN').format(safe);
}

/**
 * Validates and normalizes YYYY-MM-DD, DD/MM/YYYY, or DD-MM-YYYY to ISO YYYY-MM-DD.
 * Returns null if the string is malformed or represents an impossible calendar date.
 */
export function parseFlexibleDateInput(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let year: number;
  let month: number;
  let day: number;

  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  const dmyMatch = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(trimmed);

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (dmyMatch) {
    day = Number(dmyMatch[1]);
    month = Number(dmyMatch[2]);
    year = Number(dmyMatch[3]);
  } else {
    return null;
  }

  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }

  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function formatIndianDate(isoDate: string): string {
  const normalized = parseFlexibleDateInput(isoDate);
  if (!normalized) return 'Invalid Date';
  const [year, month, day] = normalized.split('-');
  return `${day}/${month}/${year}`;
}

export function getTodayIsoDate(referenceDate: Date = new Date()): string {
  // Shift to IST (+05:30) for Indian retail day boundaries
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const ist = new Date(referenceDate.getTime() + istOffsetMs);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysBetweenDates(targetIso: string, referenceDate: Date = new Date()): number | null {
  const normalizedTarget = parseFlexibleDateInput(targetIso);
  if (!normalizedTarget) return null;

  const todayIso = getTodayIsoDate(referenceDate);
  const [ty, tm, td] = normalizedTarget.split('-').map(Number);
  const [cy, cm, cd] = todayIso.split('-').map(Number);

  const targetUtc = Date.UTC(ty, tm - 1, td);
  const todayUtc = Date.UTC(cy, cm - 1, cd);
  return Math.round((targetUtc - todayUtc) / (24 * 60 * 60 * 1000));
}
