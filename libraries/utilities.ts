import { getFutureMatches } from '@datasert/cronjs-matcher';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
// tag numeric timestamp with date and time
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

// format cent to base currency without currency symbol
export function formatAmount(cent: number): number {
  return cent / 100;
}

// for campaign period
export function addMonth(month: number, now = new Date()) {
  return new Date(now.setMonth(now.getMonth() + month));
}

// for periods on profiles
export function getMonthYear(date = new Date(), locale = 'en') {
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    year: 'numeric',
  }).format(date);
}
export function addDays(date: Date, days: number) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + days,
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds(),
  );
}
// get money in RM from cent
export function RM(number: number) {
  return new Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR' }).format(
    number / 100,
  );
}

// locale datetime phrasing
export function getDateTimeLocale(
  date = new Date(),
  timeZone = 'Asia/Kuala_Lumpur',
  locale = 'en-MY',
) {
  return new Intl.DateTimeFormat(locale, {
    timeZone: timeZone,
    timeStyle: 'short',
    dateStyle: 'medium',
  }).format(date);
}

// timezone date
export function getDate(date: Date, locale = 'en-MY', timezone = 'Asia/Kuala_Lumpur') {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: timezone,
  }).format(date);
}

// for report dues
export function getFutureDate(frequency: string, from = new Date()) {
  const next = getFutureMatches(frequency, {
    // Cron expressions are minute-granular. Start in the following minute so a
    // job running exactly on its boundary resolves the next occurrence.
    startAt: new Date(from.getTime() + 60_000).toISOString(),
    matchCount: 1,
  })[0];
  return new Date(next);
}

// prettify partner IDs for reports
export function ID(id: number, maxLength = 4) {
  return `ID${id.toString().padStart(maxLength, '0')}`;
}

export function deterministicNumericId(value: string, length = 12) {
  const modulus = 10 ** length;
  let hash = 0;
  for (const character of value) {
    hash = (hash * 131 + (character.codePointAt(0) ?? 0)) % modulus;
  }
  return hash.toString().padStart(length, '0');
}

export function getIssuedBy(timestamp: Date, remittanceAdviceFrequency: '0 11 * * *') {
  return;
}
export function getRemitBy(timestamp: Date, remittanceDue = '30 11 * * *') {
  return getFutureDate(remittanceDue, timestamp);
}

export function getReleasedBy(
  timestamp: Date,
  remittanceDue = '30 11 * * *',
  settlementReconciliationFrequency = '0 3 * * *',
) {
  const rem = getFutureDate(remittanceDue, timestamp);
  return getFutureDate(settlementReconciliationFrequency, rem);
}
export function sentenceCase(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}
// function to split one string to two depending on the first '-' before '-'
export function splitStringStem(str: string) {
  const index = str.indexOf('-');
  if (index === -1) {
    return [str, ''];
  }
  return [str.slice(0, index), str.slice(index)];
}
// especially for database query and external services
export async function retry<T>(fn: () => Promise<T>, retries: number): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt === retries) break;
    }
  }

  throw lastError;
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function handlePrint(src: string) {
  const iframe = document.createElement('iframe');
  iframe.style.display = 'none';
  iframe.src = src;
  iframe.onload = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    iframe.contentWindow?.addEventListener('afterprint', () => {
      iframe.remove();
    });
  };
  document.body.appendChild(iframe);
}
