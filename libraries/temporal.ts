export function addMonth(month: number, now = new Date()) {
  return new Date(now.setMonth(now.getMonth() + month));
}

export function getMonthYear(date = new Date(), locale = 'en') {
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function getDateTimeLocale(
  date = new Date(),
  timeZone = 'Asia/Kuala_Lumpur',
  locale = 'en-MY',
) {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    timeStyle: 'short',
    dateStyle: 'medium',
  }).format(date);
}

export function getDateLocale(
  date = new Date(),
  timeZone = 'Asia/Kuala_Lumpur',
  locale = 'en-MY',
) {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function getTimeLocale(
  date = new Date(),
  timeZone = 'Asia/Kuala_Lumpur',
  locale = 'en-US',
) {
  const parts = new Intl.DateTimeFormat(locale, {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${value.hour}:${value.minute}${value.dayPeriod.toLowerCase()}`;
}
