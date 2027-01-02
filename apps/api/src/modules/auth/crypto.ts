import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import argon2 from 'argon2';

// OWASP-aligned Argon2id parameters for interactive logins
const ARGON2_OPTIONS: argon2.HashOptions = {
  type: argon2.argon2id,
  memoryCost: 19_456, // 19 MiB
  timeCost: 2,
  parallelism: 1,
};

const COMMON_PASSWORDS = new Set([
  'password1234',
  'password12345',
  '123456789012',
  'qwertyuiop12',
  'letmein12345',
  'admin1234567',
  'welcome12345',
  'iloveyou1234',
  'changeme1234',
  'devflow12345',
]);

let cachedDummyHash: string | null = null;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isCommonPassword(password: string): boolean {
  return COMMON_PASSWORDS.has(password.trim().toLowerCase());
}

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(hash: string, candidate: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, candidate);
  } catch {
    return false;
  }
}

export async function getDummyPasswordHash(): Promise<string> {
  if (!cachedDummyHash) {
    cachedDummyHash = await hashPassword('dummy-timing-equalization-secret');
  }
  return cachedDummyHash;
}

export function generateOpaqueToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

export function hashToken(rawToken: string): string {
  return createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

export function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

export function signCsrfToken(token: string, secret: string): string {
  return createHmac('sha256', secret).update(token, 'utf8').digest('base64url');
}

export function createCsrfPair(secret: string): { token: string; cookieValue: string } {
  const token = generateOpaqueToken(24);
  const sig = signCsrfToken(token, secret);
  return { token, cookieValue: `${token}.${sig}` };
}

export function verifyCsrfPair(
  headerToken: string | undefined,
  cookieValue: string | undefined,
  secret: string,
): boolean {
  if (!headerToken || !cookieValue) return false;
  const parts = cookieValue.split('.');
  if (parts.length !== 2) return false;
  const [cookieToken, cookieSig] = parts;
  if (!cookieToken || !cookieSig) return false;

  const expectedSig = signCsrfToken(cookieToken, secret);
  return safeEqualStrings(cookieSig, expectedSig) && safeEqualStrings(headerToken, cookieToken);
}

export function createWorkspaceSlug(name: string, uniqueSuffix: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const suffix = uniqueSuffix.slice(0, 8).toLowerCase();
  return `${base || 'workspace'}-${suffix}`;
}

export function summarizeUserAgent(raw?: string): string {
  if (!raw) return 'Unknown client';
  return (
    raw
      .replace(/[\r\n\t]+/g, ' ')
      .trim()
      .slice(0, 120) || 'Unknown client'
  );
}

export function extractIpPrefix(raw?: string): string {
  if (!raw) return 'unknown';
  if (raw.includes(':')) {
    return raw.split(':').slice(0, 4).join(':') + '::';
  }
  const parts = raw.split('.');
  if (parts.length === 4) {
    return `${parts[0]}.${parts[1]}.${parts[2]}.0`;
  }
  return 'unknown';
}
