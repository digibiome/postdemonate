import type { PartnershipWhereInput } from '@/database/resources/models/Partnership';
import { prisma } from '@/libraries/prisma';

/** Every donation ever made through these partnerships, including those removed since. */
export async function totalDonations(partnership: PartnershipWhereInput) {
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
export async function totalCampaignPeriod(campaign: { slug: string | null; launchedAt: Date }) {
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
