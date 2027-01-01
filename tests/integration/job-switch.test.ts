import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getRun, start } from 'workflow/api';
import { resolveDemoDonationTarget } from '@/services/demo';
import { groundMode } from '@/services/ground/access';
import { readDonationStages } from '@/system/operator/stages';
import { runDueJobs } from '@/system/scheduling/alarm/run-due-jobs';
import { ensureScheduler, inspectScheduler, switchJobs } from '@/system/scheduling/alarm/scheduler';
import { readJobSwitch } from '@/system/scheduling/alarm/switch';
import { makeDonation } from '@/tests/integration/donations';
import { startDatabaseFixture } from '@/tests/integration/fixture';
import { donationScheduler as formerScheduler } from '@/workflows/scheduler';
import { donationScheduler } from '@/system/scheduling/alarm/workflow';

const at = (time: string) => new Date(`2040-01-${time}:00.000Z`);

describe.sequential('the switch for scheduled jobs', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;

  beforeEach(async () => {
    fixture = await startDatabaseFixture();
  });

  afterEach(async () => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    await fixture?.dispose();
  });

  it('is on until staff turn it off, and then nothing starts or runs', async () => {
    const { client } = fixture;
    expect(await readJobSwitch(client)).toEqual({ on: true });
    await ensureScheduler(at('01T09:20').getTime(), client);
    await switchJobs(false, client, at('01T09:30'));
    const position = await inspectScheduler(client);

    // A donation or the watchdog, and the run that was asleep.
    const later = at('01T10:20').getTime();
    expect(await ensureScheduler(later, client)).toEqual({ on: false, started: false });
    const scheduledAt = '2026-12-01T10:00:00.000Z';
    const run = await start(donationScheduler, [{ scheduledAt }]);
    expect(await run.returnValue).toEqual({ scheduledAt });

    expect(await inspectScheduler(client)).toEqual(position);
    expect(await client.scheduledJobRun.count()).toBe(0);
  });

  it('catches up once when it is turned on again, without the hours in between', async () => {
    const { client } = fixture;
    const target = await resolveDemoDonationTarget('mcgyver', client);
    const donate = async (time: Date) => {
      vi.useFakeTimers({ now: time, toFake: ['Date'] });
      try {
        return (await makeDonation(client, { ...target, amount: 100 })).tag;
      } finally {
        vi.useRealTimers();
      }
    };
    await ensureScheduler(at('02T09:20').getTime(), client);
    await switchJobs(false, client, at('02T09:30'));
    const tags = [await donate(at('02T09:40')), await donate(at('04T15:10'))];

    let next = await switchJobs(true, client, at('06T09:30'));
    expect(next).toMatchObject({ on: true, logicalScheduledAt: '2040-01-06T10:00:00.000Z' });
    // Turning on what is on changes nothing.
    next = await switchJobs(true, client, at('06T09:31'));
    expect(next).toMatchObject({ logicalScheduledAt: '2040-01-06T10:00:00.000Z' });

    let minute = '2040-01-06T10:00:00.000Z';
    while (minute < '2040-01-07T04:00:00.000Z') {
      minute = (await runDueJobs(minute, client)).logicalScheduledAt;
    }
    for (const tag of tags) {
      expect((await readDonationStages(tag, client))?.status).toBe('RELEASED');
    }
    const jobs = await client.scheduledJobRun.findMany();
    expect(jobs.filter(({ status }) => status !== 'COMPLETED')).toEqual([]);
    expect(jobs.filter(({ scheduledAt }) => scheduledAt < at('06T10:00'))).toEqual([]);
  });

  it('is off on a preview, and goes off again after a day', async () => {
    const { client } = fixture;
    vi.stubEnv('GROUND_ENABLED', '');
    expect(groundMode()).toBe('off');
    vi.stubEnv('VERCEL_ENV', 'preview');
    expect(groundMode()).toBe('preview');

    expect(await readJobSwitch(client)).toEqual({ on: false });
    expect(await ensureScheduler(at('01T09:20').getTime(), client)).toMatchObject({ on: false });
    expect(await inspectScheduler(client)).toMatchObject({ state: null });

    expect(await switchJobs(true, client, at('01T09:30'))).toMatchObject({
      logicalScheduledAt: '2040-01-01T10:00:00.000Z',
    });
    const until = at('02T09:30');
    expect(await readJobSwitch(client, at('02T09:29'))).toEqual({ on: true, until });
    expect(await readJobSwitch(client, until)).toEqual({ on: false });
    expect(await switchJobs(true, client, at('05T09:30'))).toMatchObject({
      logicalScheduledAt: '2040-01-05T10:00:00.000Z',
    });
  });

  // Remove this with workflows/scheduler.
  it('moves a chain that started at the former path to the new one', async () => {
    const scheduledAt = new Date(Math.floor(Date.now() / 60_000) * 60_000).toISOString();
    const former = await start(formerScheduler, [{ scheduledAt }]);
    expect(await former.workflowName).toContain('workflows/scheduler');

    const { next, continuedAs } = await former.returnValue;
    expect(next! > scheduledAt).toBe(true);
    const following = getRun(continuedAs!);
    expect(await following.workflowName).toContain('system/scheduling/alarm/workflow');
    await following.cancel();
  });
});
