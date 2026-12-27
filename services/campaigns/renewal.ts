import type { PrismaClient } from '@/database/resources/client';
import { campaignPeriodAt } from '@/domain/campaign';

/** Starts a new period for every campaign whose period has ended. */
export async function renewEndedCampaigns(client: PrismaClient, at: Date) {
  const ended = await client.campaign.findMany({
    where: { endedAt: { lte: at } },
    select: { id: true, slug: true, launchedAt: true, endedAt: true },
  });
  let renewed = 0;
  for (const campaign of ended) {
    const period = campaignPeriodAt(campaign, at);
    // Matching the old end keeps a concurrent run from renewing the campaign twice.
    const { count } = await client.campaign.updateMany({
      where: { id: campaign.id, endedAt: campaign.endedAt },
      data: period,
    });
    renewed += count;
  }
  return renewed;
}
