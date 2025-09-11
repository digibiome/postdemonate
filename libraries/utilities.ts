import { type Donation } from '@/services/donation';
import { getFutureMatches } from '@datasert/cronjs-matcher';
import { DonationStatus } from '@prisma/client';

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

// current donation progress
export function progress(donation: Donation) {
  switch (donation.status) {
    case DonationStatus.ACKNOWLEDGED:
      return 1;
    case DonationStatus.ISSUED:
      return 2;
    case DonationStatus.REMITTED:
      return 4;
    case DonationStatus.SCHEDULED:
    case DonationStatus.RELEASED:
      return 5;
    default:
      return 3;
  }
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
    startAt: from.toISOString(),
    matchCount: 1,
  })[0];
  return new Date(next);
}

// prettify partner IDs for reports
export function ID(id: number) {
  return `ID${id.toString().padStart(4, '0')}`;
}

// message tracker through whatsapp
export async function whatsapp(
  text: string,
  from = process.env.WHATSAPP_PHONE_NUMBER_ID,
  token = process.env.WHATSAPP_SYSTEM_USER_ACCESS_TOKEN,
) {
  if (!from || !token) {
    throw new Error('WhatsApp configuration is missing');
  }
  const headers = new Headers();
  headers.append('Content-Type', 'application/json');
  headers.append('Authorization', `Bearer ${token}`);

  try {
    const response = await fetch(`https://graph.facebook.com/v22.0/${from}/messages`, {
      method: 'POST',
      headers,
      body: text,
    });
    const result: {
      messaging_product: string;
      contacts: { input: string; wa_id: string }[];
      messages: {
        id: string;
        message_status: string;
      }[];
    } = await response.json();
    console.dir(result);
    return result;
  } catch (error) {
    console.error(error);
  }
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
