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
  let notifications: typeof import('@/services/account/tracker/notification');
  let outbox: string;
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

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
    outbox = join(await mkdtemp(join(tmpdir(), 'outbox-')), 'push.jsonl');
    vi.stubEnv('PUSH_OUTBOX_PATH', outbox);
    vi.stubEnv('PUSH_DELIVERY', '');
    vi.stubEnv('BETTER_AUTH_SECRET', 'test-only-not-a-secret-test-only-not-a-secret');
    vi.stubEnv('BETTER_AUTH_URL', 'http://localhost:3000');
    ({ auth } = await import('@/libraries/better-auth/server'));
    credentials = await import('@/services/account/credentials');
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

  it('does not expose sign-up or sign-in endpoints that skip the attempt limit', async () => {
    for (const path of ['sign-in/email', 'sign-up/email']) {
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
