import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AccountErrorCode } from '@/domain/errors/account';
import { startDatabaseFixture } from '@/tests/integration/fixture';

describe.sequential('accounts and browser notifications', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;
  let auth: typeof import('@/libraries/better-auth/server').auth;
  let credentials: typeof import('@/services/account/credentials');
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
    await fixture.rpc({ action: 'trackingFollow', userId, donationTag, timezone: 'UTC' });
  }

  async function sentMessages() {
    const content = await readFile(outbox, 'utf8').catch(() => '');
    return content
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as { endpoint: string; body: string; url: string });
  }

  async function userIdFor(email: string) {
    const [user] = await fixture.sql<{ id: string }>('SELECT id FROM "User" WHERE email = ?', [
      email,
    ]);
    return user?.id;
  }

  async function sentResetTokens(email: string) {
    const content = await readFile(emailOutbox, 'utf8').catch(() => '');
    return content
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as { to: string; text: string })
      .filter(({ to }) => to === email)
      .map(({ text }) => new URL(text.match(/https?:\S+/)![0]).searchParams.get('token')!);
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
    ({ auth } = await import('@/libraries/better-auth/server'));
    credentials = await import('@/services/account/credentials');
    reset = await import('@/services/account/password-reset');
    notifications = await import('@/services/account/tracker/notification');

    const [journey] = await fixture.sql<{ partnershipId: number; pointId: number }>(
      "SELECT partnershipId, pointId FROM DemoJourney WHERE key = 'mcgyver'",
    );
    const donation = await fixture.rpc<{ data: { tag: string } }>({
      action: 'createDonation',
      data: {
        ...journey,
        currency: 'MYR',
        amount: 100,
        timezone: 'Asia/Kuala_Lumpur',
        timestamp: '2027-04-01T00:00:00.000Z',
      },
    });
    if (!donation.body.ok) throw new Error(donation.body.error);
    donationTag = donation.body.result.data.tag;
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await fixture?.dispose();
  });

  it('notifies an anonymous follower once per step, and stays quiet while paused', async () => {
    const { userId } = await newBrowser();
    await follow(userId, 'https://fcm.googleapis.com/anonymous');
    await fixture.rpc({ action: 'notifyFollowers' });
    expect(await sentMessages()).toEqual([]);

    await fixture.run('UPDATE Donation SET status = ? WHERE tag = ?', ['REMITTED', donationTag]);
    await Promise.all([
      fixture.rpc({ action: 'notifyFollowers' }),
      fixture.rpc({ action: 'notifyFollowers' }),
    ]);
    const [message, ...others] = await sentMessages();
    expect(others).toEqual([]);
    expect(message.url).toBe(`/donations/${encodeURIComponent(donationTag)}`);
    expect(message.body).toContain('RM');

    await notifications.updateNotifications(userId, false);
    await fixture.run('UPDATE Donation SET status = ? WHERE tag = ?', ['RELEASED', donationTag]);
    await fixture.rpc({ action: 'notifyFollowers' });
    expect(await sentMessages()).toHaveLength(1);
    const [tracking] = await fixture.sql<{ status: string }>(
      'SELECT status FROM Tracking WHERE userId = ?',
      [userId],
    );
    expect(tracking.status).toBe('RELEASED');
  });

  it('moves the browser list and notifications into a new account', async () => {
    const browser = await newBrowser();
    await follow(browser.userId, 'https://fcm.googleapis.com/moves');
    await credentials.createAccount({ email: 'donor@example.test', password }, browser.headers);

    const accountId = await userIdFor('donor@example.test');
    expect(accountId).not.toBe(browser.userId);
    const [moved] = await fixture.sql<{ trackings: number; subscriptions: number; old: number }>(
      `SELECT
         (SELECT COUNT(*) FROM Tracking WHERE userId = ?) AS trackings,
         (SELECT COUNT(*) FROM PushSubscription WHERE userId = ?) AS subscriptions,
         (SELECT COUNT(*) FROM "User" WHERE id = ?) AS old`,
      [accountId, accountId, browser.userId],
    );
    expect(moved).toEqual({ trackings: 1, subscriptions: 1, old: 0 });
    expect(await credentials.hasPassword(accountId)).toBe(true);
  });

  it('merges another browser on sign-in and refuses a second account for the email', async () => {
    const browser = await newBrowser();
    await follow(browser.userId, 'https://fcm.googleapis.com/second');
    await expect(
      credentials.createAccount({ email: 'donor@example.test', password }, browser.headers),
    ).rejects.toMatchObject({ code: AccountErrorCode.EMAIL_TAKEN });

    await credentials.signIn({ email: 'donor@example.test', password }, browser.headers);
    const [merged] = await fixture.sql<{ count: number }>(
      'SELECT COUNT(*) AS count FROM PushSubscription WHERE userId = ?',
      [await userIdFor('donor@example.test')],
    );
    expect(merged.count).toBe(2);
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
    await fixture.run(
      `INSERT INTO User (id, name, email, emailVerified, createdAt, updatedAt, isAnonymous, phoneNumber)
       VALUES ('phone-user', '+60123', '+60123@postdonate.com', FALSE, ?, ?, FALSE, '+60123')`,
      ['2027-04-01T00:00:00.000Z', '2027-04-01T00:00:00.000Z'],
    );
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
    const [first, second] = await sentResetTokens(email);
    const stored = await fixture.sql<{ identifier: string }>(
      'SELECT identifier FROM Verification WHERE value = ?',
      [userId],
    );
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
    expect(await fixture.sql('SELECT id FROM Session WHERE userId = ?', [userId])).toEqual([]);

    const browser = await newBrowser();
    await expect(credentials.signIn({ email, password }, browser.headers)).rejects.toMatchObject({
      code: AccountErrorCode.INVALID_CREDENTIALS,
    });
    await credentials.signIn({ email, password: next }, browser.headers);
  });

  it('refuses an expired reset link', async () => {
    const email = 'phone@example.test';
    await reset.sendResetLink(email);
    const [token] = await sentResetTokens(email);
    await fixture.run('UPDATE Verification SET expiresAt = ? WHERE value = ?', [
      '2020-01-01T00:00:00.000Z',
      'phone-user',
    ]);
    expect(await reset.isResetTokenValid(token)).toBe(false);
    await expect(reset.resetPassword(token, password)).rejects.toMatchObject({
      code: AccountErrorCode.INVALID_RESET_LINK,
    });
  });

  it('sends nothing to unknown or placeholder addresses', async () => {
    const { userId } = await newBrowser();
    const [{ email: placeholder }] = await fixture.sql<{ email: string }>(
      'SELECT email FROM "User" WHERE id = ?',
      [userId],
    );
    for (const email of ['nobody@example.test', placeholder]) {
      await reset.sendResetLink(email);
      expect(await sentResetTokens(email)).toEqual([]);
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
      const rows = await fixture.sql('SELECT id FROM Verification WHERE identifier = ?', [
        `reset-request:${email}`,
      ]);
      expect(rows).toHaveLength(3);
    }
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
