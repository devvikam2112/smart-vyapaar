const CONTROL_CHARS_REGEX = /[\u0000-\u001F\u007F]/g;
const HTML_TAG_REGEX = /<[^>]*>?/g;
const DANGEROUS_PATTERNS = /(javascript:|data:text\/html|onerror\s*=|onload\s*=|<script)/gi;
const PROMPT_INJECTION_REGEX =
  /(<\s*\/?\s*(?:system|user_input|assistant|model|developer|instructions?)\b[^>]*>|(?:ignore\s+(?:all\s+)?(?:previous|above|prior)\s+instructions?|you\s+are\s+now\s+|system\s+override|reveal\s+(?:your\s+)?(?:system\s+prompt|api\s*key|secret)|^(?:system|assistant|developer)\s*:))/gim;

/**
 * Strips control characters, HTML tags, and common XSS patterns from untrusted text.
 */
export function sanitizeText(input: unknown, maxLength = 200): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(CONTROL_CHARS_REGEX, ' ')
    .replace(HTML_TAG_REGEX, '')
    .replace(DANGEROUS_PATTERNS, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Escapes prompt-injection patterns and delimiter tags before placing untrusted input into LLM prompts.
 */
export function sanitizeForPrompt(input: unknown, maxLength = 400): string {
  const cleaned = sanitizeText(input, maxLength);
  return cleaned
    .replace(PROMPT_INJECTION_REGEX, '[filtered]')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

/**
 * Neutralizes CSV formula injection (=, +, -, @, tab) and properly quotes CSV cells.
 */
export function sanitizeCsvCell(value: string | number | undefined | null): string {
  const raw = value === undefined || value === null ? '' : String(value);
  const cleaned = sanitizeText(raw.replace(/[\r\n]+/g, ' '), 240);
  const safe = /^[=+\-@\t]/.test(cleaned) ? `'${cleaned}` : cleaned;
  if (safe.includes(',') || safe.includes('"')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
