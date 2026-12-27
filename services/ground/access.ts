import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { isDevelopment, readSetting, requireSetting } from '@/system/settings';
import { log } from '@/system/telemetry';

const COOKIE = 'ground-session';
const SESSION_SECONDS = 12 * 60 * 60;
const MIN_PASSWORD_LENGTH = 13;

type Credentials = { username: string; password: string };

type GroundMode =
  | { mode: 'off' }
  /** Local development: no sign-in, and nobody else shares the data. */
  | { mode: 'local' }
  | { mode: 'shared'; credentials: Credentials };

/**
 * Off unless GROUND_ENABLED is exactly `true`. Only the build decides whether sign-in is
 * needed: a request's host name can be faked. A deployment without proper credentials
 * stays off instead of opening to everyone.
 */
export function groundMode(): GroundMode {
  if (readSetting('GROUND_ENABLED') !== 'true') return { mode: 'off' };
  if (isDevelopment()) return { mode: 'local' };
  const username = readSetting('GROUND_USERNAME');
  const password = readSetting('GROUND_PASSWORD');
  if (!username || !password || password.length < MIN_PASSWORD_LENGTH) {
    log.error(
      `/ground stays off: set GROUND_USERNAME and a GROUND_PASSWORD of at least ${MIN_PASSWORD_LENGTH} characters`,
    );
    return { mode: 'off' };
  }
  return { mode: 'shared', credentials: { username, password } };
}

function hmac(value: string) {
  return createHmac('sha256', requireSetting('BETTER_AUTH_SECRET')).update(value).digest();
}

/** Signs the expiry together with the credentials, so changing them ends every session. */
function sign(expiresAt: number, { username, password }: Credentials) {
  return hmac(JSON.stringify(['ground', username, password, expiresAt]));
}

export function createGroundToken(credentials: Credentials, now = Date.now()) {
  const expiresAt = now + SESSION_SECONDS * 1000;
  return `${expiresAt}.${sign(expiresAt, credentials).toString('hex')}`;
}

export function verifyGroundToken(
  token: string | undefined,
  credentials: Credentials,
  now = Date.now(),
) {
  const [, expiry, signature] = /^(\d{1,15})\.([0-9a-f]{64})$/.exec(token ?? '') ?? [];
  if (expiry === undefined || Number(expiry) <= now) return false;
  return timingSafeEqual(Buffer.from(signature, 'hex'), sign(Number(expiry), credentials));
}

/** Compares hashes, so neither the time taken nor the length reveals anything. */
export function matchesCredentials(input: Credentials, expected: Credentials) {
  const username = timingSafeEqual(hmac(input.username), hmac(expected.username));
  const password = timingSafeEqual(hmac(input.password), hmac(expected.password));
  return username && password;
}

/** 404s when `/ground` is off. Otherwise says whether this visitor may use it. */
export async function readGroundAccess() {
  const ground = groundMode();
  if (ground.mode === 'off') notFound();
  if (ground.mode === 'local') return { shared: false, allowed: true };
  const token = (await cookies()).get(COOKIE)?.value;
  return { shared: true, allowed: verifyGroundToken(token, ground.credentials) };
}

/** Guards every action. The page's own check does not cover them: they can be called directly. */
export async function requireGroundAccess() {
  const access = await readGroundAccess();
  if (!access.allowed) notFound();
  return access;
}

export async function startGroundSession(credentials: Credentials) {
  (await cookies()).set(COOKIE, createGroundToken(credentials), {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/ground',
    maxAge: SESSION_SECONDS,
  });
}

export async function endGroundSession() {
  (await cookies()).delete({ name: COOKIE, path: '/ground' });
}
