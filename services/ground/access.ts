import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { auth } from '@/services/account/auth';
import { isStaff } from '@/services/account/staff';
import { isDevelopment, isPreview, readSetting } from '@/system/settings';

/** Donors stay signed in for a year. These controls ask for the password again much sooner. */
const SIGN_IN_LASTS_MS = 12 * 60 * 60 * 1000;

type GroundAccess =
  /** `shared` is false where no donor's data is at stake: in local development and on previews. */
  | { allowed: true; shared: boolean; staffId?: string }
  /** `signedInAs` is set when the visitor has an account that is not staff. */
  | { allowed: false; signedInAs?: string };

/**
 * Off unless GROUND_ENABLED is exactly `true`, except on previews. Those are only open to members
 * of the Vercel team, and accounts cannot sign in there, so they ask for nothing more. Only
 * Vercel and the build decide which kind of site this is: a request's host name can be faked.
 */
export function groundMode() {
  if (isPreview()) return 'preview';
  if (readSetting('GROUND_ENABLED') !== 'true') return 'off';
  return isDevelopment() ? 'local' : 'staff';
}

/** Whether these request headers carry a recent sign-in of a staff account. */
export async function checkStaffSession(
  requestHeaders: Headers,
  now = Date.now(),
): Promise<GroundAccess> {
  const current = await auth.api.getSession({
    headers: requestHeaders,
    query: { disableRefresh: true },
  });
  if (!current || current.user.isAnonymous) return { allowed: false };
  const { user, session } = current;
  if (!(await isStaff(user.id))) return { allowed: false, signedInAs: user.email };
  // Visits renew a session but keep its creation time, which is when the password was given.
  if (now - session.createdAt.getTime() >= SIGN_IN_LASTS_MS) return { allowed: false };
  return { allowed: true, shared: true, staffId: user.id };
}

/** 404s when `/ground` is off. Otherwise says whether this visitor may use it. */
export async function readGroundAccess(): Promise<GroundAccess> {
  const mode = groundMode();
  if (mode === 'off') notFound();
  if (mode === 'local' || mode === 'preview') return { allowed: true, shared: false };
  return await checkStaffSession(await headers());
}

/** Guards every action. The page's own check does not cover them: they can be called directly. */
export async function requireGroundAccess() {
  const access = await readGroundAccess();
  if (!access.allowed) notFound();
  return access;
}
