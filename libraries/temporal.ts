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
