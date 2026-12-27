import type { PartnershipWhereInput } from '@/database/resources/models/Partnership';
import { prisma } from '@/libraries/prisma';

type Totals = { donationCount: number; donationTotal: number };

/** What the list pages show of a merchant, charity or campaign. */
export const overviewSelect = { name: true, slug: true, summary: true } as const;

/** Finds the merchant, charity or campaign that is on top of its list page. */
export const featuredNow = { featured: { some: { status: 'ACTIVE' } } } as const;

/** Adds the totals of a record that was looked up. Null when there was none. */
export async function withTotals<Found extends object>(
  found: Found | null,
  readTotals: (found: Found) => Promise<Totals>,
) {
  return found && { ...found, ...(await readTotals(found)) };
}

/** Every donation ever made through these partnerships, including those removed since. */
export async function totalDonations(partnership: PartnershipWhereInput): Promise<Totals> {
  const [donations, removed] = await Promise.all([
    prisma.donation.aggregate({
      where: { partnership },
      _count: true,
      _sum: { amount: true },
    }),
    prisma.partnership.aggregate({
      where: partnership,
      _sum: { removedDonationCount: true, removedDonationAmount: true },
    }),
  ]);
  return {
    donationCount: donations._count + (removed._sum.removedDonationCount ?? 0),
    donationTotal: (donations._sum.amount ?? 0) + (removed._sum.removedDonationAmount ?? 0),
  };
}

/** The donations of a campaign's current period. Earlier periods are not counted. */
export async function totalCampaignPeriod(campaign: {
  slug: string | null;
  launchedAt: Date;
}): Promise<Totals> {
  const { _count, _sum } = await prisma.donation.aggregate({
    where: {
      partnership: { campaign: { slug: campaign.slug } },
      createdAt: { gte: campaign.launchedAt },
    },
    _count: true,
    _sum: { amount: true },
  });
  return { donationCount: _count, donationTotal: _sum.amount ?? 0 };
}
