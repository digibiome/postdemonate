import { PUSH_HOSTS } from '@/domain/push';

type Level = 'info' | 'warn' | 'error';

/**
 * What a line is about. Use the same names everywhere, such as `jobId`, `donationTag` and
 * `acknowledgementTag`, so that one search finds everything about one thing.
 */
type Details = Record<string, unknown> & { level?: never; message?: never; error?: never };

const MAX_DEPTH = 6;
const PRIVATE_NAME = /password|secret|email|endpoint|p256dh|authorization|cookie|^(auth|token)$/i;

const EMAIL = /[\w.+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}/gi;
const PUSH_ADDRESS = new RegExp(
  `https://([\\w-]+\\.)*(${PUSH_HOSTS.join('|').replaceAll('.', '\\.')})[^\\s"'\`]*`,
  'gi',
);
/** Prisma repeats a refused query in its message, with the values. */
const PRIVATE_FIELD = /\b(password|p256dh|auth|token)(["']?\s*:\s*)(["'])(?:\\.|(?!\3).)*\3/gi;

function withoutPrivateText(text: string) {
  return text
    .replace(PRIVATE_FIELD, '$1$2[removed]')
    .replace(PUSH_ADDRESS, '[push address]')
    .replace(EMAIL, '[email]');
}

/** Prepares a value for the log: errors become plain, and private values are taken out. */
function loggable(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return withoutPrivateText(value);
  if (typeof value === 'bigint') return String(value);
  if (typeof value !== 'object' || value === null || value instanceof Date) return value;
  if (depth === MAX_DEPTH) return '[too deep]';
  if (value instanceof Error) {
    // Only these: libraries hang whole requests on their errors, with addresses in them.
    const { name, message, stack, cause, code, statusCode, context } = value as Error &
      Record<string, unknown>;
    return loggable({ name, message, code, statusCode, context, stack, cause }, depth + 1);
  }
  if (Array.isArray(value)) return value.map((item) => loggable(item, depth + 1));
  return Object.fromEntries(
    Object.entries(value).map(([name, item]) => [
      name,
      PRIVATE_NAME.test(name) && item != null ? '[removed]' : loggable(item, depth + 1),
    ]),
  );
}

/** Vercel takes the level of a line from the function that wrote it. */
const CONSOLE = { info: 'log', warn: 'warn', error: 'error' } as const;

function writeLine(level: Level, message: string, details: Record<string, unknown> = {}) {
  const line = { level, message, ...(loggable(details) as object) };
  console[CONSOLE[level]](JSON.stringify(line));
}

/**
 * Writes the server's log: one line of JSON for each event, with `level`, `message` and the
 * details beside them. It takes out email addresses, passwords and notification addresses.
 */
export const log = {
  info: (message: string, details?: Details) => writeLine('info', message, details),
  /** Something was refused, as it should be. */
  warn: (message: string, details?: Details) => writeLine('warn', message, details),
  /** Something failed that should work. */
  error: (message: string, error?: unknown, details?: Details) =>
    writeLine('error', message, error === undefined ? details : { ...details, error }),
};
