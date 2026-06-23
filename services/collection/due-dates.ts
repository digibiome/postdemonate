import { getNextOccurrence } from '@/system/scheduling/cron';

export function getRemitBy(timestamp: Date, remittanceDue = '30 11 * * *') {
  return getNextOccurrence(remittanceDue, timestamp);
}

export function getReleasedBy(
  timestamp: Date,
  remittanceDue = '30 11 * * *',
  settlementReconciliationFrequency = '0 3 * * *',
) {
  const remitBy = getNextOccurrence(remittanceDue, timestamp);
  return getNextOccurrence(settlementReconciliationFrequency, remitBy);
}
