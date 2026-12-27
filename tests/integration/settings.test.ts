import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  findSettingProblems,
  readSetting,
  reportSettingProblems,
  requireSetting,
} from '@/system/settings';

const working = {
  NODE_ENV: 'production',
  DATABASE_URL: 'postgresql://user:hunter2@localhost:5432/postdonate',
  BETTER_AUTH_SECRET: 'secret',
  BETTER_AUTH_URL: 'https://demo.example.test',
  CRON_SECRET: 'secret',
};
const live = {
  VAPID_PUBLIC_KEY: 'public',
  VAPID_PRIVATE_KEY: 'private',
  VAPID_SUBJECT: 'mailto:test@example.test',
  RESEND_API_KEY: 'key',
  EMAIL_FROM: 'Postdonate <no-reply@example.test>',
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('settings', () => {
  it('accepts features that are off, and features that are fully set up', () => {
    expect(findSettingProblems(working)).toEqual([]);
    expect(findSettingProblems({ ...working, VAPID_PUBLIC_KEY: '', EMAIL_FROM: '' })).toEqual([]);
    expect(findSettingProblems({ ...working, VAPID_SUBJECT: live.VAPID_SUBJECT })).toEqual([]);
    expect(findSettingProblems({ ...working, ...live })).toEqual([]);
  });

  it('names every missing setting at once', () => {
    expect(findSettingProblems({ NODE_ENV: 'production' })).toEqual([
      'DATABASE_URL is missing',
      'BETTER_AUTH_SECRET is missing',
      'BETTER_AUTH_URL is missing',
      'CRON_SECRET is missing',
    ]);
  });

  it('notices a feature that is only half set up, once it delivers for real', () => {
    const half = { ...working, ...live, VAPID_SUBJECT: '', EMAIL_FROM: '' };
    expect(findSettingProblems(half)).toEqual([
      'VAPID_SUBJECT is missing, and the settings beside it are set',
      'EMAIL_FROM is missing, and the settings beside it are set',
    ]);
    expect(findSettingProblems({ ...half, NODE_ENV: 'development' })).toEqual([]);
  });

  it('names badly formed settings without repeating their values', () => {
    const problems = findSettingProblems({
      ...working,
      DATABASE_URL: 'mysql://user:hunter2@localhost/postdonate',
      BETTER_AUTH_URL: 'demo.example.test',
      PUSH_DELIVERY: 'Live',
      EMAIL_DELIVERY: 'local',
    });
    expect(problems).toEqual([
      'DATABASE_URL must be a postgresql address',
      'BETTER_AUTH_URL must be an http or https address',
      'PUSH_DELIVERY must be "live" or "local"',
      'EMAIL_DELIVERY cannot be local in production',
    ]);
    expect(problems.join()).not.toContain('hunter2');
  });

  it('reports problems in one message and does not stop the server', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const [name, value] of Object.entries({ ...working, BETTER_AUTH_URL: '' })) {
      vi.stubEnv(name, value);
    }
    reportSettingProblems();
    expect(error).toHaveBeenCalledTimes(1);
    expect(error.mock.calls[0][0]).toContain('BETTER_AUTH_URL is missing');
  });

  it('refuses to hand out a setting that is missing or badly formed', () => {
    expect(readSetting('EMAIL_FROM', { EMAIL_FROM: '' })).toBeUndefined();
    expect(() => requireSetting('EMAIL_FROM', {})).toThrow('EMAIL_FROM');
    expect(() => readSetting('BETTER_AUTH_URL', { BETTER_AUTH_URL: 'nowhere' })).toThrow(
      'BETTER_AUTH_URL must be',
    );
  });
});
