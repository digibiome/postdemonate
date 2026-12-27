import type { PrismaClient } from '@/database/resources/client';
import { removeOldDonations } from '@/services/campaigns/cleanup';
import { renewEndedCampaigns } from '@/services/campaigns/renewal';

/**
 * Runs with every scheduler minute, when the database is awake anyway. A failure is logged and
 * left for the next minute, so that it never holds up donations or payments.
 */
export async function keepCampaignsCurrent(client: PrismaClient, at: Date) {
  try {
    const renewed = await renewEndedCampaigns(client, at);
    const removed = await removeOldDonations(client);
    if (renewed + removed.reports + removed.jobs > 0) {
      console.dir({ message: 'campaign upkeep completed', at: at.toISOString(), renewed, removed });
    }
  } catch (error) {
    console.error('Campaign upkeep failed', error);
  }
}
