import { z } from 'zod';
import { SystemError } from '@/system/errors';
import { log } from '@/system/telemetry';

type Environment = Record<string, string | undefined>;

const text = z.string().optional();
const webAddress = z
  .url({ protocol: /^https?$/, error: 'must be an http or https address' })
  .optional();
const delivery = z.enum(['live', 'local'], { error: 'must be "live" or "local"' }).optional();

/**
 * Every setting the server reads. Blank counts as missing. All are optional here, because
 * `requireSetting` and `findSettingProblems` decide what has to be there.
 */
const SettingsSchema = z.object({
  DATABASE_URL: z
    .url({ protocol: /^postgres(ql)?$/, error: 'must be a postgresql address' })
    .optional(),
  BETTER_AUTH_SECRET: text,
  BETTER_AUTH_URL: webAddress,
  CRON_SECRET: text,
  NEXT_PUBLIC_DEMO_URL: webAddress,
  PUSH_DELIVERY: delivery,
  PUSH_OUTBOX_PATH: text,
  VAPID_PUBLIC_KEY: text,
  VAPID_PRIVATE_KEY: text,
  VAPID_SUBJECT: z
    .string()
    .regex(/^(mailto|https):/, 'must start with mailto: or https:')
    .optional(),
  EMAIL_DELIVERY: delivery,
  EMAIL_OUTBOX_PATH: text,
  RESEND_API_KEY: text,
  EMAIL_FROM: text,
  GROUND_ENABLED: text,
  NODE_ENV: text,
  /** The last two are set by Vercel on its own machines. */
  VERCEL: text,
  VERCEL_ENV: text,
});

type Settings = z.infer<typeof SettingsSchema>;
export type SettingName = keyof Settings;

const settingNames = Object.keys(SettingsSchema.shape) as SettingName[];

/** Messages name the setting and never repeat its value, which may be a secret. */
function parseSetting(name: SettingName, env: Environment) {
  const { data, error } = SettingsSchema.shape[name].safeParse(env[name] || undefined);
  return { value: data, problem: error && `${name} ${error.issues[0].message}` };
}

/** Reads the environment on every call, because tests change it while they run. */
export function readSetting<Name extends SettingName>(
  name: Name,
  env: Environment = process.env,
): Settings[Name] {
  const { value, problem } = parseSetting(name, env);
  if (problem) throw new SystemError(problem);
  return value as Settings[Name];
}

export function requireSetting<Name extends SettingName>(
  name: Name,
  env: Environment = process.env,
): NonNullable<Settings[Name]> {
  const value = readSetting(name, env);
  if (value === undefined) throw new SystemError(`Missing required environment variable: ${name}`);
  return value as NonNullable<Settings[Name]>;
}

/** Written out in full, so that the build fixes the answer and the environment cannot change it. */
export function isDevelopment() {
  return process.env.NODE_ENV === 'development';
}

/** Whether this is a Vercel preview, where the scheduler must not keep itself running. */
export function isPreview() {
  return readSetting('VERCEL_ENV') === 'preview';
}

/** Settings that only work together. All of them missing means that the feature is off. */
const LIVE_DELIVERY = {
  PUSH_DELIVERY: ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT'],
  EMAIL_DELIVERY: ['RESEND_API_KEY', 'EMAIL_FROM'],
} as const;

/** Lists what is missing or badly formed. A feature that is off is not a problem. */
export function findSettingProblems(env: Environment = process.env): string[] {
  const problems = settingNames.flatMap((name) => parseSetting(name, env).problem ?? []);
  const isMissing = (name: SettingName) => !env[name];
  const production = env.NODE_ENV === 'production';

  const required: SettingName[] = ['DATABASE_URL', 'BETTER_AUTH_SECRET', 'BETTER_AUTH_URL'];
  if (production) required.push('CRON_SECRET');
  problems.push(...required.filter(isMissing).map((name) => `${name} is missing`));

  for (const mode of ['PUSH_DELIVERY', 'EMAIL_DELIVERY'] as const) {
    if (production && env[mode] === 'local') problems.push(`${mode} cannot be local in production`);
    const live = env[mode] === 'live' || (production && !env[mode]);
    const missing = LIVE_DELIVERY[mode].filter(isMissing);
    // The example file fills in the subject, so on its own it does not turn the feature on.
    const started = LIVE_DELIVERY[mode].some(
      (name) => name !== 'VAPID_SUBJECT' && !isMissing(name),
    );
    if (live && started && missing.length > 0) {
      problems.push(
        ...missing.map((name) => `${name} is missing, and the settings beside it are set`),
      );
    }
  }
  return problems;
}

/**
 * Runs once when the server starts. It reports and carries on, so one bad setting does not
 * take down the pages that never use it. Code that needs the setting still refuses to run.
 */
export function reportSettingProblems() {
  const problems = findSettingProblems();
  if (problems.length > 0) log.error('Check the environment settings', undefined, { problems });
}
