import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { isProfileRemovalDay, lastProfileRemovalAt, unusedProfileCutoff } from '@/domain/profile';
import {
  keepProfilesCurrent,
  previewUnusedProfileRemoval,
  removeUnusedProfiles,
} from '@/services/account/cleanup';
import { startDatabaseFixture } from '@/tests/integration/fixture';

const date = (value: string) => new Date(value);

describe('unused profile dates', () => {
  it('deletes from the 28th until the month ends, in Malaysia', () => {
    expect(isProfileRemovalDay(date('2027-01-27T15:59:59.999Z'))).toBe(false);
    expect(isProfileRemovalDay(date('2027-01-27T16:00:00.000Z'))).toBe(true);
    expect(isProfileRemovalDay(date('2027-01-31T15:59:59.999Z'))).toBe(true);
    expect(isProfileRemovalDay(date('2027-01-31T16:00:00.000Z'))).toBe(false);
    expect(isProfileRemovalDay(date('2027-02-28T00:00:00.000Z'))).toBe(true);
  });

  it('counts four weeks back', () => {
    expect(unusedProfileCutoff(date('2027-01-29T00:00:00Z'))).toEqual(date('2027-01-01T00:00:00Z'));
  });

  it('finds the last deletion before a date', () => {
    const during = date('2027-01-29T00:00:00Z');
    expect(lastProfileRemovalAt(during)).toEqual(during);
    expect(lastProfileRemovalAt(date('2027-01-10T00:00:00Z'))).toEqual(
      date('2026-12-31T15:59:59.999Z'),
    );
    expect(lastProfileRemovalAt(date('2027-01-31T16:00:00Z'))).toEqual(
      date('2027-01-31T15:59:59.999Z'),
    );
  });
});

describe.sequential('unused profiles', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;
  let auth: typeof import('@/libraries/better-auth/server').auth;
  let credentials: typeof import('@/services/account/credentials');
  let donationTag: string;
  let serviceId: number;

  const REMOVAL_DAY = date('2027-01-29T00:00:00Z');
  const CUTOFF = date('2027-01-01T00:00:00Z');
  const BEFORE_CUTOFF = new Date(CUTOFF.getTime() - 1);
  const LONG_AGO = date('2026-11-01T00:00:00Z');

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
    vi.stubEnv('BETTER_AUTH_SECRET', 'test-only-not-a-secret-test-only-not-a-secret');
    vi.stubEnv('BETTER_AUTH_URL', 'http://localhost:3000');
    ({ auth } = await import('@/libraries/better-auth/server'));
    credentials = await import('@/services/account/credentials');

    const { client, rpc } = fixture;
    const { partnershipId, pointId, amounts } = await client.demoJourney.findUniqueOrThrow({
      where: { key: 'mcgyver' },
    });
    const { body } = await rpc<{ data: { tag: string } }>({
      action: 'createDonation',
      data: { partnershipId, pointId, amount: amounts[0], timestamp: LONG_AGO },
    });
    if (!body.ok) throw new Error(body.error);
    donationTag = body.result.data.tag;
    serviceId = (await client.service.findFirstOrThrow()).id;
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await fixture?.dispose();
  });

  beforeEach(async () => {
    await fixture.client.user.deleteMany();
    await fixture.client.verification.deleteMany();
  });

  /** A profile with everything that hangs from one. */
  async function addProfile(id: string, lastUsedAt: Date, isAnonymous = false) {
    await fixture.client.user.create({
      data: {
        id,
        name: id,
        email: `${id}@example.test`,
        emailVerified: false,
        isAnonymous,
        createdAt: LONG_AGO,
        updatedAt: LONG_AGO,
        lastUsedAt,
        sessions: { create: { id, token: id, expiresAt: LONG_AGO } },
        accounts: { create: { id, accountId: id, providerId: 'credential', password: 'hash' } },
        trackings: { create: { donationTag } },
        trackerProfiles: { create: { serviceId } },
        pushSubscriptions: {
          create: { endpoint: `https://push.example/${id}`, p256dh: 'key', auth: 'auth' },
        },
      },
    });
  }

  async function remaining() {
    const users = await fixture.client.user.findMany({
      orderBy: { id: 'asc' },
      select: { id: true },
    });
    return users.map(({ id }) => id);
  }

  async function lastUsedAt(id: string) {
    const user = await fixture.client.user.findUniqueOrThrow({ where: { id } });
    return user.lastUsedAt;
  }

  it('deletes accounts and anonymous profiles unused for four weeks, and nobody else', async () => {
    const { client } = fixture;
    await addProfile('unused-account', BEFORE_CUTOFF);
    await addProfile('unused-anonymous', LONG_AGO, true);
    await addProfile('used-account', CUTOFF);
    await addProfile('used-anonymous', REMOVAL_DAY, true);
    const donations = await client.donation.count();

    expect(await previewUnusedProfileRemoval(client, REMOVAL_DAY)).toEqual({
      cutoff: CUTOFF,
      accounts: 1,
      anonymous: 1,
      followedDonations: 2,
      devices: 2,
    });
    expect(await remaining()).toHaveLength(4);

    expect(await removeUnusedProfiles(client, REMOVAL_DAY)).toBe(2);
    expect(await remaining()).toEqual(['used-account', 'used-anonymous']);
    for (const count of [
      client.session.count(),
      client.account.count(),
      client.tracking.count(),
      client.trackerProfile.count(),
      client.pushSubscription.count(),
    ]) {
      expect(await count).toBe(2);
    }
    expect(await client.donation.count()).toBe(donations);
    expect(await removeUnusedProfiles(client, REMOVAL_DAY)).toBe(0);
  });

  it('deletes nothing earlier in the month', async () => {
    await addProfile('unused', LONG_AGO);
    expect(await removeUnusedProfiles(fixture.client, date('2027-01-27T15:59:00Z'))).toBe(0);
    expect(await remaining()).toEqual(['unused']);
  });

  it('clears expired sign-in attempts, which hold email addresses', async () => {
    const { client } = fixture;
    const attempt = (id: string, expiresAt: Date) => ({ id, identifier: id, value: '', expiresAt });
    await client.verification.createMany({
      data: [
        attempt('expired', BEFORE_CUTOFF),
        attempt('open', new Date(REMOVAL_DAY.getTime() + 1)),
      ],
    });
    await removeUnusedProfiles(client, REMOVAL_DAY);
    const left = await client.verification.findMany({ select: { id: true } });
    expect(left).toEqual([{ id: 'open' }]);
  });

  it('counts signing in as use, also after signing out', async () => {
    const { client } = fixture;
    const login = { email: 'donor@example.test', password: 'correct horse battery' };
    const anonymous = await auth.api.signInAnonymous({ returnHeaders: true });
    const cookie = anonymous.headers.getSetCookie().map((value) => value.split(';')[0]);
    await credentials.createAccount(login, new Headers({ cookie: cookie.join('; ') }));
    const { id } = await client.user.findUniqueOrThrow({ where: { email: login.email } });

    await client.user.update({ where: { id }, data: { lastUsedAt: LONG_AGO } });
    const before = new Date();
    await credentials.signIn(login, new Headers());
    await client.session.deleteMany({ where: { userId: id } });
    expect((await lastUsedAt(id)).getTime()).toBeGreaterThanOrEqual(before.getTime());
  });

  it('counts a visit as use once a day', async () => {
    const { client } = fixture;
    const { headers, response } = await auth.api.signInAnonymous({ returnHeaders: true });
    const { id } = response!.user;
    const cookie = headers.getSetCookie().map((value) => value.split(';')[0]);
    const visit = () =>
      auth.api.getSession({ headers: new Headers({ cookie: cookie.join('; ') }) });

    await client.user.update({ where: { id }, data: { lastUsedAt: LONG_AGO } });
    await visit();
    expect(await lastUsedAt(id)).toEqual(LONG_AGO);

    // Sessions last seven days, so this one was last renewed two days ago.
    const expiresAt = new Date(Date.now() + 5 * 24 * 60 * 60_000);
    await client.session.updateMany({ where: { userId: id }, data: { expiresAt } });
    const before = new Date();
    await visit();
    expect((await lastUsedAt(id)).getTime()).toBeGreaterThanOrEqual(before.getTime());
  });

  it('does not let a failure stop the scheduler', async () => {
    const { client } = fixture;
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(client.user, 'findMany').mockRejectedValueOnce(new Error('database gone'));
    await expect(keepProfilesCurrent(client, REMOVAL_DAY)).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledOnce();
    vi.restoreAllMocks();
  });
});
