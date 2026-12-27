const DEFAULT_TIMEZONE = 'Asia/Kuala_Lumpur';

/** Reads a time zone sent by the page. Formatting a date in an unknown one would throw. */
export function parseTimezone(value: unknown) {
  if (typeof value !== 'string' || value === '') return DEFAULT_TIMEZONE;
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return value;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}
