import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { unusedProfileCutoff } from '@/domain/profile';
import {
  keepProfilesCurrent,
  previewUnusedProfileRemoval,
  removeUnusedProfiles,
} from '@/services/account/cleanup';
import { removeStaff } from '@/services/account/staff';
import { makeDonation } from '@/tests/integration/donations';
import { startDatabaseFixture } from '@/tests/integration/fixture';

const date = (value: string) => new Date(value);

describe('unused profile dates', () => {
  it('counts one year back', () => {
    expect(unusedProfileCutoff(date('2027-12-27T05:00:00Z'))).toEqual(date('2026-12-27T05:00:00Z'));
    expect(unusedProfileCutoff(date('2028-02-29T05:00:00Z'))).toEqual(date('2027-02-28T05:00:00Z'));
  });
});

describe.sequential('unused profiles', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;
  let auth: typeof import('@/services/account/auth').auth;
  let credentials: typeof import('@/services/account/credentials');
  let donationTag: string;
  let serviceId: number;

  const REMOVAL_DAY = date('2028-01-01T00:00:00Z');
  const CUTOFF = date('2027-01-01T00:00:00Z');
  const BEFORE_CUTOFF = new Date(CUTOFF.getTime() - 1);
  const LONG_AGO = date('2026-11-01T00:00:00Z');

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
    vi.stubEnv('BETTER_AUTH_SECRET', 'test-only-not-a-secret-test-only-not-a-secret');
    vi.stubEnv('BETTER_AUTH_URL', 'http://localhost:3000');
    ({ auth } = await import('@/services/account/auth'));
    credentials = await import('@/services/account/credentials');

    const { client } = fixture;
    const { partnershipId, pointId, amounts } = await client.demoJourney.findUniqueOrThrow({
      where: { key: 'mcgyver' },
    });
    ({ tag: donationTag } = await makeDonation(client, {
      partnershipId,
      pointId,
      amount: amounts[0],
      timestamp: LONG_AGO,
    }));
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

  it('deletes accounts and anonymous profiles unused for a year, and nobody else', async () => {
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

    // Sessions last 365 days, so this one was last renewed two days ago.
    const expiresAt = new Date(Date.now() + 363 * 24 * 60 * 60_000);
    await client.session.updateMany({ where: { userId: id }, data: { expiresAt } });
    const before = new Date();
    await visit();
    expect((await lastUsedAt(id)).getTime()).toBeGreaterThanOrEqual(before.getTime());
    const session = await client.session.findFirstOrThrow({ where: { userId: id } });
    const year = 365 * 24 * 60 * 60_000;
    expect(session.expiresAt.getTime()).toBeGreaterThanOrEqual(before.getTime() + year);
  });

  it('keeps staff accounts, and starts the year again when access is removed', async () => {
    const { client } = fixture;
    await addProfile('staff', LONG_AGO);
    await client.user.update({ where: { id: 'staff' }, data: { isStaff: true } });
    expect(await previewUnusedProfileRemoval(client, REMOVAL_DAY)).toMatchObject({ accounts: 0 });
    expect(await removeUnusedProfiles(client, REMOVAL_DAY)).toBe(0);

    const before = new Date();
    expect(await removeStaff('staff@example.test', client)).toBe(true);
    expect((await lastUsedAt('staff')).getTime()).toBeGreaterThanOrEqual(before.getTime());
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
