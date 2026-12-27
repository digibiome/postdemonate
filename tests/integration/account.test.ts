import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AccountErrorCode } from '@/domain/errors/account';
import { notifyFollowers } from '@/services/notification/followers';
import { followDonation } from '@/services/tracking/follow';
import { makeDonation } from '@/tests/integration/donations';
import { startDatabaseFixture } from '@/tests/integration/fixture';

describe.sequential('accounts and browser notifications', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;
  let auth: typeof import('@/services/account/auth').auth;
  let credentials: typeof import('@/services/account/credentials');
  let confirmation: typeof import('@/services/account/confirmation');
  let reset: typeof import('@/services/account/password-reset');
  let notifications: typeof import('@/services/account/tracker/notification');
  let outbox: string;
  let emailOutbox: string;
  let donationTag: string;
  const password = 'correct horse battery';

  /** Signs in anonymously like a new browser and returns its user and cookie. */
  async function newBrowser() {
    const { headers, response } = await auth.api.signInAnonymous({ returnHeaders: true });
    const cookie = headers
      .getSetCookie()
      .map((value) => value.split(';')[0])
      .join('; ');
    return { userId: response!.user.id, headers: new Headers({ cookie }) };
  }

  async function follow(userId: string, endpoint: string) {
    await notifications.savePushSubscription(userId, { endpoint, p256dh: 'key', auth: 'auth' });
    await followDonation({ userId, donationTag, timezone: 'UTC' }, fixture.client);
  }

  async function sentMessages() {
    const content = await readFile(outbox, 'utf8').catch(() => '');
    return content
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as { endpoint: string; body: string; url: string });
  }

  async function userIdFor(email: string) {
    const { id } = await fixture.client.user.findUniqueOrThrow({ where: { email } });
    return id;
  }

  async function sentTokens(email: string, path = '/reset-password') {
    const content = await readFile(emailOutbox, 'utf8').catch(() => '');
    return content
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as { to: string; text: string })
      .filter(({ to }) => to === email)
      .map(({ text }) => new URL(text.match(/https?:\S+/)![0]))
      .filter(({ pathname }) => pathname === path)
      .map(({ searchParams }) => searchParams.get('token')!);
  }

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
    outbox = join(await mkdtemp(join(tmpdir(), 'outbox-')), 'push.jsonl');
    vi.stubEnv('PUSH_OUTBOX_PATH', outbox);
    vi.stubEnv('PUSH_DELIVERY', '');
    emailOutbox = join(await mkdtemp(join(tmpdir(), 'outbox-')), 'email.jsonl');
    vi.stubEnv('EMAIL_OUTBOX_PATH', emailOutbox);
    vi.stubEnv('EMAIL_DELIVERY', '');
    vi.stubEnv('BETTER_AUTH_SECRET', 'test-only-not-a-secret-test-only-not-a-secret');
    vi.stubEnv('BETTER_AUTH_URL', 'http://localhost:3000');
    ({ auth } = await import('@/services/account/auth'));
    credentials = await import('@/services/account/credentials');
    confirmation = await import('@/services/account/confirmation');
    reset = await import('@/services/account/password-reset');
    notifications = await import('@/services/account/tracker/notification');

    const { client } = fixture;
    const { partnershipId, pointId } = await client.demoJourney.findUniqueOrThrow({
      where: { key: 'mcgyver' },
    });
    ({ tag: donationTag } = await makeDonation(client, {
      partnershipId,
      pointId,
      amount: 100,
      timezone: 'Asia/Kuala_Lumpur',
      timestamp: new Date('2027-04-01T00:00:00.000Z'),
    }));
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await fixture?.dispose();
  });

  it('notifies an anonymous follower once per step, and stays quiet while paused', async () => {
    const { userId } = await newBrowser();
    await follow(userId, 'https://fcm.googleapis.com/anonymous');
    await notifyFollowers(fixture.client);
    expect(await sentMessages()).toEqual([]);

    await fixture.client.donation.update({
      where: { tag: donationTag },
      data: { status: 'REMITTED' },
    });
    await Promise.all([notifyFollowers(fixture.client), notifyFollowers(fixture.client)]);
    const [message, ...others] = await sentMessages();
    expect(others).toEqual([]);
    expect(message.url).toBe(`/donations/${encodeURIComponent(donationTag)}`);
    expect(message.body).toContain('RM');

    await notifications.updateNotifications(userId, false);
    await fixture.client.donation.update({
      where: { tag: donationTag },
      data: { status: 'RELEASED' },
    });
    await notifyFollowers(fixture.client);
    expect(await sentMessages()).toHaveLength(1);
    expect(await fixture.client.tracking.findMany({ where: { userId } })).toMatchObject([
      { status: 'RELEASED' },
    ]);
  });

  it('moves the browser list and notifications into a new account', async () => {
    const browser = await newBrowser();
    await follow(browser.userId, 'https://fcm.googleapis.com/moves');
    await credentials.createAccount({ email: 'donor@example.test', password }, browser.headers);

    const accountId = await userIdFor('donor@example.test');
    expect(accountId).not.toBe(browser.userId);
    const { client } = fixture;
    expect({
      trackings: await client.tracking.count({ where: { userId: accountId } }),
      subscriptions: await client.pushSubscription.count({ where: { userId: accountId } }),
      old: await client.user.count({ where: { id: browser.userId } }),
    }).toEqual({ trackings: 1, subscriptions: 1, old: 0 });
    expect(await credentials.hasPassword(accountId)).toBe(true);
  });

  it('merges another browser on sign-in and refuses a second account for the email', async () => {
    const browser = await newBrowser();
    await follow(browser.userId, 'https://fcm.googleapis.com/second');
    await expect(
      credentials.createAccount({ email: 'donor@example.test', password }, browser.headers),
    ).rejects.toMatchObject({ code: AccountErrorCode.EMAIL_TAKEN });

    await credentials.signIn({ email: 'donor@example.test', password }, browser.headers);
    const userId = await userIdFor('donor@example.test');
    expect(await fixture.client.pushSubscription.count({ where: { userId } })).toBe(2);
  });

  it('tracks and removes notifications for one browser at a time', async () => {
    const userId = await userIdFor('donor@example.test');
    const [first, second] = ['moves', 'second'].map((id) => `https://fcm.googleapis.com/${id}`);
    const { userId: stranger } = await newBrowser();
    expect(await notifications.receivesNotifications(userId, first)).toBe(true);
    expect(await notifications.receivesNotifications(userId, 'https://elsewhere')).toBe(false);
    expect(await notifications.receivesNotifications(stranger, first)).toBe(false);

    // Subscriptions saved before names existed get one, which is then kept.
    await notifications.namePushSubscription(userId, first, 'Safari on Mac');
    await notifications.namePushSubscription(userId, first, 'Something else');
    expect(await notifications.listPushSubscriptions(userId)).toMatchObject([
      { endpoint: first, browser: 'Safari on Mac' },
      { endpoint: second, browser: null },
    ]);

    const before = (await sentMessages()).length;
    expect(await notifications.sendTestNotification(stranger, first, '/')).toBe('expired');
    for (let test = 0; test < 5; test += 1) {
      expect(await notifications.sendTestNotification(userId, first, '/')).toBe('sent');
    }
    await expect(notifications.sendTestNotification(userId, first, '/')).rejects.toMatchObject({
      code: AccountErrorCode.TOO_MANY_ATTEMPTS,
    });
    const tests = (await sentMessages()).slice(before);
    expect(tests.map(({ endpoint }) => endpoint)).toEqual(Array(5).fill(first));

    await notifications.removePushSubscription(stranger, first);
    expect(await notifications.receivesNotifications(userId, first)).toBe(true);
    await notifications.removePushSubscription(userId, first);
    expect(await notifications.receivesNotifications(userId, first)).toBe(false);
    expect(await notifications.receivesNotifications(userId, second)).toBe(true);
  });

  it('blocks sign-in after ten wrong passwords, even with the right one', async () => {
    const { headers } = await newBrowser();
    for (let attempt = 0; attempt < 10; attempt += 1) {
      await expect(
        credentials.signIn({ email: 'donor@example.test', password: 'wrong' }, headers),
      ).rejects.toMatchObject({ code: AccountErrorCode.INVALID_CREDENTIALS });
    }
    await expect(
      credentials.signIn({ email: 'donor@example.test', password }, headers),
    ).rejects.toMatchObject({ code: AccountErrorCode.TOO_MANY_ATTEMPTS });
  });

  it('lets an existing phone-only account add an email and password', async () => {
    const at = new Date('2027-04-01T00:00:00.000Z');
    await fixture.client.user.create({
      data: {
        id: 'phone-user',
        name: '+60123',
        email: '+60123@postdonate.com',
        emailVerified: false,
        createdAt: at,
        updatedAt: at,
        isAnonymous: false,
        phoneNumber: '+60123',
      },
    });
    await expect(
      credentials.addCredentials('phone-user', { email: 'donor@example.test', password }),
    ).rejects.toMatchObject({ code: AccountErrorCode.EMAIL_TAKEN });
    await credentials.addCredentials('phone-user', { email: 'phone@example.test', password });
    const { headers } = await newBrowser();
    await credentials.signIn({ email: 'phone@example.test', password }, headers);
  });

  it('resets a password once, signs out everywhere, and lifts the sign-in limit', async () => {
    const email = 'forgot@example.test';
    const next = 'a brand new password';
    const { headers } = await newBrowser();
    await credentials.createAccount({ email, password }, headers);
    const userId = await userIdFor(email);
    for (let attempt = 0; attempt < 11; attempt += 1) {
      await credentials.signIn({ email, password: 'wrong' }, headers).catch(() => undefined);
    }

    await reset.sendResetLink(email);
    await reset.sendResetLink(email);
    const [first, second] = await sentTokens(email);
    const stored = await fixture.client.verification.findMany({
      where: { value: userId },
      select: { identifier: true },
    });
    expect(stored).toHaveLength(2);
    expect(JSON.stringify(stored)).not.toContain(first);

    expect(await reset.isResetTokenValid(second)).toBe(true);
    await reset.resetPassword(second, next);
    for (const token of [first, second, 'made-up']) {
      expect(await reset.isResetTokenValid(token)).toBe(false);
      await expect(reset.resetPassword(token, next)).rejects.toMatchObject({
        code: AccountErrorCode.INVALID_RESET_LINK,
      });
    }
    expect(await fixture.client.session.count({ where: { userId } })).toBe(0);

    const browser = await newBrowser();
    await expect(credentials.signIn({ email, password }, browser.headers)).rejects.toMatchObject({
      code: AccountErrorCode.INVALID_CREDENTIALS,
    });
    await credentials.signIn({ email, password: next }, browser.headers);
  });

  it('refuses an expired reset link', async () => {
    const email = 'phone@example.test';
    await reset.sendResetLink(email);
    const [token] = await sentTokens(email);
    await fixture.client.verification.updateMany({
      where: { value: 'phone-user' },
      data: { expiresAt: new Date('2020-01-01T00:00:00.000Z') },
    });
    expect(await reset.isResetTokenValid(token)).toBe(false);
    await expect(reset.resetPassword(token, password)).rejects.toMatchObject({
      code: AccountErrorCode.INVALID_RESET_LINK,
    });
  });

  it('sends nothing to unknown or placeholder addresses', async () => {
    const { userId } = await newBrowser();
    const { email: placeholder } = await fixture.client.user.findUniqueOrThrow({
      where: { id: userId },
    });
    for (const email of ['nobody@example.test', placeholder]) {
      await reset.sendResetLink(email);
      expect(await sentTokens(email)).toEqual([]);
    }
  });

  it('allows three reset requests per address, whether or not it has an account', async () => {
    for (const email of ['donor@example.test', 'nobody@example.test']) {
      for (let request = 0; request < 3; request += 1) await reset.checkResetRequest(email);
      for (let request = 0; request < 2; request += 1) {
        await expect(reset.checkResetRequest(email)).rejects.toMatchObject({
          code: AccountErrorCode.TOO_MANY_ATTEMPTS,
        });
      }
      // Refused requests are not counted, so they cannot extend the wait.
      const identifier = `reset-request:${email}`;
      expect(await fixture.client.verification.count({ where: { identifier } })).toBe(3);
    }
  });

  it('confirms an address through the emailed link, which is stored hashed', async () => {
    const email = 'new@example.test';
    const { headers } = await newBrowser();
    const userId = await credentials.createAccount({ email, password }, headers);
    const isConfirmed = async () =>
      (await fixture.client.user.findUniqueOrThrow({ where: { id: userId } })).emailVerified;
    expect(await isConfirmed()).toBe(false);
    // An unconfirmed account can still sign in.
    await credentials.signIn({ email, password }, (await newBrowser()).headers);

    await confirmation.welcomeAccount(userId, null);
    const [token] = await sentTokens(email, '/confirm-email');
    const stored = await fixture.client.verification.findMany({ where: { value: userId } });
    expect(stored).toHaveLength(1);
    expect(JSON.stringify(stored)).not.toContain(token);

    // Reading the link, as the page does, confirms nothing.
    expect(await confirmation.readConfirmationLink(token)).toEqual({ email, confirmed: false });
    expect(await reset.isResetTokenValid(token)).toBe(false);
    expect(await isConfirmed()).toBe(false);
    await confirmation.confirmEmail(token);
    await confirmation.confirmEmail(token);
    expect(await isConfirmed()).toBe(true);
    expect(await confirmation.readConfirmationLink(token)).toEqual({ email, confirmed: true });

    await confirmation.sendConfirmationLink(userId, null);
    expect(await sentTokens(email, '/confirm-email')).toHaveLength(1);
  });

  it('refuses a confirmation link that is made up, expired, or for a deleted account', async () => {
    const email = 'late@example.test';
    const { headers } = await newBrowser();
    const userId = await credentials.createAccount({ email, password }, headers);
    await confirmation.sendConfirmationLink(userId, null);
    await confirmation.sendConfirmationLink(userId, null);
    const [expired, orphaned] = await sentTokens(email, '/confirm-email');
    const refuses = async (token: string) => {
      expect(await confirmation.readConfirmationLink(token)).toBeNull();
      await expect(confirmation.confirmEmail(token)).rejects.toMatchObject({
        code: AccountErrorCode.INVALID_CONFIRMATION_LINK,
      });
    };
    await refuses('made-up');

    const { client } = fixture;
    const oldest = await client.verification.findFirstOrThrow({
      where: { value: userId },
      orderBy: { createdAt: 'asc' },
    });
    await client.verification.update({
      where: { id: oldest.id },
      data: { expiresAt: new Date('2020-01-01T00:00:00.000Z') },
    });
    await refuses(expired);

    await client.user.delete({ where: { id: userId } });
    await credentials.createAccount({ email, password }, (await newBrowser()).headers);
    await refuses(orphaned);
  });

  it('limits confirmation emails per address and per visitor', async () => {
    const ids: string[] = [];
    for (let visitor = 0; visitor < 21; visitor += 1) {
      const { userId } = await newBrowser();
      await credentials.addCredentials(userId, { email: `bulk-${visitor}@example.test`, password });
      ids.push(userId);
    }
    const tooMany = { code: AccountErrorCode.TOO_MANY_ATTEMPTS };
    for (const id of ids.slice(0, 20)) await confirmation.sendConfirmationLink(id, '203.0.113.7');
    await expect(confirmation.sendConfirmationLink(ids[20], '203.0.113.7')).rejects.toMatchObject(
      tooMany,
    );
    // A new account is not refused because its email was.
    await confirmation.welcomeAccount(ids[20], '203.0.113.7');
    expect(await sentTokens('bulk-20@example.test', '/confirm-email')).toEqual([]);

    for (let link = 0; link < 2; link += 1) await confirmation.sendConfirmationLink(ids[0], null);
    await expect(confirmation.sendConfirmationLink(ids[0], null)).rejects.toMatchObject(tooMany);
  });

  it('confirms the address when a password is reset, and never at the account’s own request', async () => {
    const email = 'reset-confirms@example.test';
    const { headers } = await newBrowser();
    const userId = await credentials.createAccount({ email, password }, headers);
    const { headers: signedIn } = await auth.api.signInEmail({
      body: { email, password },
      returnHeaders: true,
    });
    const cookie = signedIn
      .getSetCookie()
      .map((value) => value.split(';')[0])
      .join('; ');
    const post = (path: string, body: object) =>
      auth.handler(
        new Request(`http://localhost:3000/api/auth/${path}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:3000', cookie },
          body: JSON.stringify(body),
        }),
      );
    await post('update-user', { name: 'renamed', emailVerified: true });
    await post('send-verification-email', { email });
    const read = () => fixture.client.user.findUniqueOrThrow({ where: { id: userId } });
    expect(await read()).toMatchObject({ emailVerified: false });
    expect(await sentTokens(email, '/confirm-email')).toEqual([]);

    await reset.sendResetLink(email);
    const [token] = await sentTokens(email);
    await reset.resetPassword(token, password);
    expect(await read()).toMatchObject({ emailVerified: true });
  });

  it('does not expose account endpoints that skip the attempt limits', async () => {
    for (const path of [
      'sign-in/email',
      'sign-up/email',
      'request-password-reset',
      'reset-password',
    ]) {
      const response = await auth.handler(
        new Request(`http://localhost:3000/api/auth/${path}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:3000' },
          body: JSON.stringify({ name: 'x', email: 'api@example.test', password }),
        }),
      );
      expect(response.status).toBe(404);
    }
  });
});
