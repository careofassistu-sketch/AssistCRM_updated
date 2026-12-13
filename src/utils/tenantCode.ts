// Opaque company portal code utilities shared by both client (Vite) and server (Express).
// Masks numeric company IDs so raw tenant IDs never appear in shareable Login or Enquiry URLs.

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'; // 32 URL-safe lowercase chars (no 0/1/i/l/o)
const ROUND_KEYS = [0x9e37, 0x7f4a, 0xc6ef, 0x372f] as const;

function feistelRound(half: number, key: number): number {
  const mixed = Math.imul((half ^ key) & 0xffff, 0x45d9f3b) >>> 0;
  return ((mixed >>> 16) ^ mixed) & 0xffff;
}

function scramble32(value: number): number {
  let left = (value >>> 16) & 0xffff;
  let right = value & 0xffff;
  for (let i = 0; i < ROUND_KEYS.length; i += 1) {
    const nextLeft = right;
    const nextRight = (left ^ feistelRound(right, ROUND_KEYS[i])) & 0xffff;
    left = nextLeft;
    right = nextRight;
  }
  return ((left << 16) | right) >>> 0;
}

function unscramble32(value: number): number {
  let left = (value >>> 16) & 0xffff;
  let right = value & 0xffff;
  for (let i = ROUND_KEYS.length - 1; i >= 0; i -= 1) {
    const prevRight = left;
    const prevLeft = (right ^ feistelRound(left, ROUND_KEYS[i])) & 0xffff;
    left = prevLeft;
    right = prevRight;
  }
  return ((left << 16) | right) >>> 0;
}

function computeTag16(scrambled: number): number {
  return (Math.imul((scrambled ^ 0x85ebca6b) >>> 0, 0xc2b2ae35) >>> 16) & 0xffff;
}

/**
 * Deterministically encodes a positive numeric companyId into a non-sequential,
 * opaque 10-character URL-safe portal code (48 bits = 32-bit Feistel payload + 16-bit tag).
 */
export function encodeCompanyPortalCode(companyId: number): string {
  if (!Number.isInteger(companyId) || companyId <= 0 || companyId > 0x7fffffff) {
    throw new Error('Company ID must be a positive 32-bit integer.');
  }
  const scrambled = scramble32(companyId >>> 0);
  const tag = computeTag16(scrambled);
  // Pack 48 bits into a BigInt-free pair (high 16 bits = tag, low 32 bits = scrambled)
  // Emit 10 base-32 chars (50 bits capacity, top 2 bits 0)
  let hi = tag & 0xffff;
  let lo = scrambled >>> 0;
  const chars: string[] = new Array(10);
  for (let i = 9; i >= 0; i -= 1) {
    const idx = lo & 31;
    chars[i] = ALPHABET[idx];
    // Shift 48-bit (hi:lo) right by 5 bits
    lo = ((lo >>> 5) | ((hi & 31) << 27)) >>> 0;
    hi = hi >>> 5;
  }
  return chars.join('');
}

/**
 * Decodes a deterministic 10-character portal code back to its numeric companyId.
 * Returns null if the code is malformed, random (server-mapped), or fails integrity check.
 */
export function decodeCompanyPortalCode(code: string): number | null {
  const normalized = String(code || '').trim().toLowerCase();
  if (normalized.length !== 10) return null;

  let hi = 0;
  let lo = 0;
  for (let i = 0; i < 10; i += 1) {
    const val = ALPHABET.indexOf(normalized[i]);
    if (val === -1) return null;
    // Shift (hi:lo) left by 5 bits and OR in val
    hi = ((hi << 5) | (lo >>> 27)) >>> 0;
    lo = (((lo << 5) >>> 0) | val) >>> 0;
  }

  // Top bits above 48 must be 0
  if ((hi & ~0xffff) !== 0) return null;

  const scrambled = lo >>> 0;
  const tag = hi & 0xffff;
  if (computeTag16(scrambled) !== tag) return null;

  const companyId = unscramble32(scrambled);
  if (!Number.isInteger(companyId) || companyId <= 0 || companyId > 0x7fffffff) {
    return null;
  }
  return companyId;
}

/**
 * Generates a cryptographically random 12-character URL-safe opaque portal code
 * for newly provisioned companies.
 */
export function generateRandomPortalCode(): string {
  const bytes = new Uint8Array(12);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += ALPHABET[bytes[i] & 31];
  }
  return out;
}

/**
 * Validates that a portal code string contains only safe URL characters and a sensible length.
 */
export function sanitizePortalCode(raw: unknown): string | null {
  const trimmed = String(raw ?? '').trim().toLowerCase();
  if (!/^[a-z0-9_-]{6,32}$/.test(trimmed)) return null;
  return trimmed;
}

/**
 * Returns the masked portal code for any company object, falling back cleanly
 * to the deterministic masked code for pre-existing companies.
 */
export function getCompanyPortalCode(company: { id: number; portalCode?: string }): string {
  const existing = company.portalCode ? sanitizePortalCode(company.portalCode) : null;
  return existing ?? encodeCompanyPortalCode(company.id);
}

export function buildAgencyLoginPath(portalCode: string): string {
  return `/portal/${encodeURIComponent(portalCode)}/login`;
}

export function buildAgencyEnquiryPath(portalCode: string): string {
  return `/portal/${encodeURIComponent(portalCode)}/enquiry`;
}
