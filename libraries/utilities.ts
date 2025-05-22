import { getFutureMatches } from '@datasert/cronjs-matcher';

interface Tag {
  service: string | null;
  charity: string | null;
  campaign: string | null;
  merchant: string | null;
  site: string | null;
  point: number | null;
  currency: string | null;
  amount: number | null;
  timestamp: string | null;
  version: string | null;
}

export function taggify(elements: Tag): string {
  return Object.values(elements).join('-');
}
export function formatTimestamp(date: Date, timezone: string = 'Asia/Kuala_Lumpur'): string {
  const p: Record<string, string> = new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: 'numeric',
    second: 'numeric',
    fractionalSecondDigits: 3,
    hour12: false,
    timeZone: timezone,
  })
    .formatToParts(date)
    .reduce((acc: Record<string, string>, part) => {
      acc[part.type] = part.value;
      return acc;
    }, {});

  return `${p.year}${p.month}${p.day}-${p.hour}:${p.minute}:${p.second}.${p.fractionalSecond}`;
}

export function formatAmount(cent: number): number {
  return cent / 100;
}

export function addMonth(month: number, now = new Date()) {
  return new Date(now.setMonth(now.getMonth() + month));
}

export function getMonthYear(date = new Date(), locale = 'en') {
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function RM(number: number) {
  return new Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR' }).format(
    number / 100,
  );
}

export function getDateTimeLocale(
  date = new Date(),
  locale = 'en',
  timeZone = 'Asia/Kuala_Lumpur',
) {
  return new Intl.DateTimeFormat(locale, {
    timeZone: timeZone,
    timeStyle: 'short',
    dateStyle: 'medium',
  }).format(date);
}

export function getfutureDate(frequency: string, from: string) {
  return getFutureMatches(frequency, {
    startAt: from,
    matchCount: 1,
  })[0];
}
export function ID(id: number) {
  return `ID${id.toString().padStart(4, '0')}`;
}
