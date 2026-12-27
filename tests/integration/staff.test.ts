import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AccountErrorCode } from '@/domain/errors/account';
import { startDatabaseFixture } from '@/tests/integration/fixture';

describe.sequential('staff accounts', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;
  let auth: typeof import('@/services/account/auth').auth;
  let credentials: typeof import('@/services/account/credentials');
  let reset: typeof import('@/services/account/password-reset');
  let staff: typeof import('@/services/account/staff');
  let access: typeof import('@/services/ground/access');
  let emailOutbox: string;
  const email = 'admin@example.test';
  const password = 'thirteen chars or more';
  const HOUR = 60 * 60 * 1000;

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
    emailOutbox = join(await mkdtemp(join(tmpdir(), 'outbox-')), 'email.jsonl');
    vi.stubEnv('EMAIL_OUTBOX_PATH', emailOutbox);
    vi.stubEnv('EMAIL_DELIVERY', '');
    vi.stubEnv('BETTER_AUTH_SECRET', 'test-only-not-a-secret-test-only-not-a-secret');
    vi.stubEnv('BETTER_AUTH_URL', 'http://localhost:3000');
    ({ auth } = await import('@/services/account/auth'));
    credentials = await import('@/services/account/credentials');
    reset = await import('@/services/account/password-reset');
    staff = await import('@/services/account/staff');
    access = await import('@/services/ground/access');
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await fixture?.dispose();
  });

  const cookieFrom = (headers: Headers) =>
    new Headers({
      cookie: headers
        .getSetCookie()
        .map((value) => value.split(';')[0])
        .join('; '),
    });

  async function newBrowser() {
    const { headers } = await auth.api.signInAnonymous({ returnHeaders: true });
    return cookieFrom(headers);
  }

  /** Signs in and returns the browser's cookie. */
  async function signInCookie(login: { email: string; password: string }) {
    const { headers } = await auth.api.signInEmail({ body: login, returnHeaders: true });
    return cookieFrom(headers);
  }

  async function lastResetToken(address: string) {
    await reset.sendResetLink(address);
    const lines = (await readFile(emailOutbox, 'utf8')).trim().split('\n');
    const messages = lines.map((line) => JSON.parse(line) as { to: string; text: string });
    const { text } = messages.filter(({ to }) => to === address).at(-1)!;
    return new URL(text.match(/https?:\S+/)![0]).searchParams.get('token')!;
  }

  it('lets nobody in without staff access, whatever they sign up with', async () => {
    expect(await access.checkStaffSession(new Headers())).toEqual({ allowed: false });
    expect(await access.checkStaffSession(await newBrowser())).toEqual({ allowed: false });

    // Someone registers the address before its owner does, and asks for the permission too.
    await auth.api.signUpEmail({
      body: { name: 'x', email, password, isStaff: true } as never,
    });
    const cookie = await signInCookie({ email, password });
    expect(await access.checkStaffSession(cookie)).toEqual({ allowed: false, signedInAs: email });

    cookie.set('Content-Type', 'application/json');
    cookie.set('Origin', 'http://localhost:3000');
    await auth.handler(
      new Request('http://localhost:3000/api/auth/update-user', {
        method: 'POST',
        headers: cookie,
        body: JSON.stringify({ name: 'renamed', isStaff: true }),
      }),
    );
    const user = await fixture.client.user.findUniqueOrThrow({ where: { email } });
    expect(user).toMatchObject({ isStaff: false });
  });

  it('gives access to the owner of the address, not to whoever registered it', async () => {
    const { client } = fixture;
    const squatter = await signInCookie({ email, password });
    const oldLink = await lastResetToken(email);
    const { id } = await client.user.findUniqueOrThrow({ where: { email } });
    await client.pushSubscription.create({
      data: {
        userId: id,
        endpoint: 'https://fcm.googleapis.com/squatter',
        p256dh: 'key',
        auth: 'auth',
      },
    });

    expect(await staff.addStaff(email)).toBe('promoted');
    expect(await access.checkStaffSession(squatter)).toEqual({ allowed: false });
    expect(await reset.isResetTokenValid(oldLink)).toBe(false);
    expect(await client.pushSubscription.count({ where: { userId: id } })).toBe(0);
    for (const attempt of [password, '']) {
      await expect(
        credentials.signIn({ email, password: attempt }, await newBrowser()),
      ).rejects.toMatchObject({ code: AccountErrorCode.INVALID_CREDENTIALS });
    }
    await expect(
      credentials.createAccount({ email, password }, await newBrowser()),
    ).rejects.toMatchObject({ code: AccountErrorCode.EMAIL_TAKEN });
    expect(await staff.listStaff()).toMatchObject([{ email, hasPassword: false }]);
  });

  it('opens with the password chosen through the emailed link, for 12 hours', async () => {
    const token = await lastResetToken(email);
    await expect(reset.resetPassword(token, 'twelve chars')).rejects.toMatchObject({
      code: AccountErrorCode.STAFF_PASSWORD_TOO_SHORT,
    });
    // The refusal does not use up the link.
    await reset.resetPassword(token, password);

    const cookie = await signInCookie({ email, password });
    const { id } = await fixture.client.user.findUniqueOrThrow({ where: { email } });
    const now = Date.now();
    expect(await access.checkStaffSession(cookie, now)).toEqual({
      allowed: true,
      shared: true,
      staffId: id,
    });
    expect(await access.checkStaffSession(cookie, now + 11 * HOUR)).toMatchObject({
      allowed: true,
    });
    expect(await access.checkStaffSession(cookie, now + 13 * HOUR)).toEqual({ allowed: false });
    // The permission is not sent to browsers.
    const session = await auth.api.getSession({ headers: cookie });
    expect(session?.user).not.toHaveProperty('isStaff');
  });

  it('keeps the password when access is given twice, and ends at once when removed', async () => {
    const cookie = await signInCookie({ email, password });
    expect(await staff.addStaff(email)).toBe('unchanged');
    expect(await access.checkStaffSession(cookie)).toMatchObject({ allowed: true });

    expect(await staff.removeStaff(email)).toBe(true);
    expect(await access.checkStaffSession(cookie)).toEqual({ allowed: false, signedInAs: email });
    expect(await staff.removeStaff(email)).toBe(false);
  });

  it('creates an account that waits for its owner to choose a password', async () => {
    const newcomer = 'new-staff@example.test';
    expect(await staff.addStaff(newcomer)).toBe('created');
    await reset.resetPassword(await lastResetToken(newcomer), password);
    const cookie = await signInCookie({ email: newcomer, password });
    expect(await access.checkStaffSession(cookie)).toMatchObject({ allowed: true });
  });

  it('still lets donors choose a password of eight characters', async () => {
    const donor = 'donor@example.test';
    await credentials.createAccount({ email: donor, password }, await newBrowser());
    await reset.resetPassword(await lastResetToken(donor), 'eight ch');
    await credentials.signIn({ email: donor, password: 'eight ch' }, await newBrowser());
  });
});

describe('whether /ground is on', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('needs the switch, and staff accounts unless it is a development server', async () => {
    const { groundMode } = await import('@/services/ground/access');
    vi.stubEnv('NODE_ENV', 'production');
    for (const value of ['', 'false', 'TRUE']) {
      vi.stubEnv('GROUND_ENABLED', value);
      expect(groundMode()).toBe('off');
    }
    vi.stubEnv('GROUND_ENABLED', 'true');
    expect(groundMode()).toBe('staff');
    vi.stubEnv('NODE_ENV', 'development');
    expect(groundMode()).toBe('local');
  });
});
