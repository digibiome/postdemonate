import { afterEach, describe, expect, it, vi } from 'vitest';
import { DomainError } from '@/domain/errors';
import { DonationErrorCode } from '@/domain/errors/donation';
import { retry } from '@/system/retry';
import { log } from '@/system/telemetry';

const PUSH_ADDRESS = 'https://web.push.apple.com/QGuQyavXutnMH-secret';

describe('the server log', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('writes one line of JSON with a level, a message and the details', () => {
    const written = vi.spyOn(console, 'log').mockImplementation(() => {});
    log.info('job done', { jobId: 'job-1', at: new Date(0), counts: { donations: 2 } });
    expect(written).toHaveBeenCalledOnce();
    const [line] = written.mock.calls[0];
    expect(line).not.toContain('\n');
    expect(JSON.parse(line)).toEqual({
      level: 'info',
      message: 'job done',
      jobId: 'job-1',
      at: '1970-01-01T00:00:00.000Z',
      counts: { donations: 2 },
    });
  });

  it('writes an error with its cause, on one line', () => {
    const written = vi.spyOn(console, 'error').mockImplementation(() => {});
    log.error('job failed', new Error('stopped', { cause: new Error('no database') }), {
      jobId: 'job-1',
    });
    const [line] = written.mock.calls[0];
    expect(line).not.toContain('\n');
    expect(JSON.parse(line)).toMatchObject({
      level: 'error',
      jobId: 'job-1',
      error: { name: 'Error', message: 'stopped', cause: { message: 'no database' } },
    });
  });

  it('keeps out email addresses, passwords and notification addresses', () => {
    const written = vi.spyOn(console, 'error').mockImplementation(() => {});
    const query = `Invalid user.update(): { email: "ali@example.com", password: "hunter\\"22" }`;
    const error = Object.assign(new Error(`${query} at ${PUSH_ADDRESS}`), {
      endpoint: PUSH_ADDRESS,
      headers: { authorization: 'vapid key' },
    });
    log.error('update failed', error, {
      email: 'ali@example.com',
      note: 'sent to ali+news@mail.example.com.my',
      subscriptions: [{ endpoint: PUSH_ADDRESS, p256dh: 'browser-key', auth: 'browser-auth' }],
    });
    const [line] = written.mock.calls[0];
    for (const secret of ['example.com', 'hunter', 'QGuQ', 'browser-', 'vapid']) {
      expect(line).not.toContain(secret);
    }
    expect(line).toContain('Invalid user.update()');
  });

  it('survives details that refer to themselves', () => {
    const written = vi.spyOn(console, 'log').mockImplementation(() => {});
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    log.info('loop', { loop });
    expect(written).toHaveBeenCalledOnce();
  });
});

describe('trying again', () => {
  it('waits before each new try, and gives up after the last one', async () => {
    const started = performance.now();
    const operation = vi.fn().mockRejectedValue(new Error('database busy'));
    await expect(retry(operation, 3)).rejects.toThrow('database busy');
    expect(operation).toHaveBeenCalledTimes(3);
    expect(performance.now() - started).toBeGreaterThan(250);
  });

  it('returns the first success', async () => {
    const operation = vi.fn().mockRejectedValueOnce(new Error('busy')).mockResolvedValue('done');
    expect(await retry(operation, 3)).toBe('done');
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it('stops at once when a rule refused the request', async () => {
    const operation = vi.fn().mockRejectedValue(new DomainError(DonationErrorCode.INVALID_AMOUNT));
    await expect(retry(operation, 3)).rejects.toThrow(DomainError);
    expect(operation).toHaveBeenCalledOnce();
  });
});
