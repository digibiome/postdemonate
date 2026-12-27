export const CAMPAIGN_PERIOD_MONTHS = 3;

/** How long donations are kept after their campaign period ends. */
export const DONATION_RETENTION_MONTHS = 12;

export type CampaignPeriod = { launchedAt: Date; endedAt: Date };

/** Adds calendar months in UTC. The 31st becomes the last day of a shorter month. */
export function addMonths(date: Date, months: number) {
  const result = new Date(date);
  result.setUTCMonth(result.getUTCMonth() + months);
  if (result.getUTCDate() !== date.getUTCDate()) result.setUTCDate(0);
  return result;
}

/**
 * The period a campaign is in at a given time. Each one starts when the last ended, so a
 * campaign that closed long ago skips the periods that have passed since.
 */
export function campaignPeriodAt({ launchedAt, endedAt }: CampaignPeriod, at: Date) {
  if (endedAt > at) return { launchedAt, endedAt };
  let periods = 1;
  while (addMonths(endedAt, periods * CAMPAIGN_PERIOD_MONTHS) <= at) periods += 1;
  return {
    launchedAt: addMonths(endedAt, (periods - 1) * CAMPAIGN_PERIOD_MONTHS),
    endedAt: addMonths(endedAt, periods * CAMPAIGN_PERIOD_MONTHS),
  };
}

/**
 * Donations made before this time belong to a period that ended at least a year ago. It is
 * itself the end of a period, because the retention time is a whole number of periods.
 */
export function donationRemovalCutoff({ launchedAt }: Pick<CampaignPeriod, 'launchedAt'>) {
  return addMonths(launchedAt, -DONATION_RETENTION_MONTHS);
}
