import type { PrismaClient } from '@/database/resources/client';
import {
  AcknowledgementStatus,
  DonationSource,
  DonationStatus,
  ScheduledJobStatus,
} from '@/database/resources/enums';
import type { AcknowledgementWhereInput } from '@/database/resources/models/Acknowledgement';
import { campaignPeriodAt, donationRemovalCutoff } from '@/domain/campaign';

// Per scheduler minute, so that a large backlog is spread over many short transactions.
const REPORTS_PER_RUN = 200;
const JOBS_PER_RUN = 1000;

const FINISHED_JOB = { in: [ScheduledJobStatus.COMPLETED, ScheduledJobStatus.FAILED] };

/**
 * The acknowledgement reports that are removed, together with their donations. A report goes
 * whole or not at all: one donation that is followed, or has not reached its charity, keeps it.
 */
function removableReports(campaignId: number, cutoff: Date): AcknowledgementWhereInput {
  return {
    partnership: { campaignId },
    status: AcknowledgementStatus.CLOSED,
    closedAt: { lte: cutoff },
    donations: {
      none: {
        OR: [{ status: { not: DonationStatus.RELEASED } }, { tracking: { some: {} } }],
      },
    },
  };
}

async function removeReports(client: PrismaClient, campaignId: number, cutoff: Date) {
  return await client.$transaction(
    async (tx) => {
      const reports = await tx.acknowledgement.findMany({
        where: removableReports(campaignId, cutoff),
        orderBy: { id: 'asc' },
        take: REPORTS_PER_RUN,
        select: { tag: true },
      });
      if (reports.length === 0) return { reports: 0, donations: 0 };

      const tags = reports.map(({ tag }) => tag);
      const totals = await tx.donation.groupBy({
        by: ['partnershipId'],
        where: { acknowledgementTag: { in: tags } },
        _count: true,
        _sum: { amount: true },
      });
      for (const { partnershipId, _count, _sum } of totals) {
        await tx.partnership.update({
          where: { id: partnershipId },
          data: {
            removedDonationCount: { increment: _count },
            removedDonationAmount: { increment: _sum.amount ?? 0 },
          },
        });
      }
      const donations = await tx.donation.deleteMany({
        where: { acknowledgementTag: { in: tags } },
      });
      const removed = await tx.acknowledgement.deleteMany({ where: { tag: { in: tags } } });

      // Another run may have removed the same reports meanwhile. Undo, or they count twice.
      const counted = totals.reduce((sum, { _count }) => sum + _count, 0);
      if (donations.count !== counted || removed.count !== tags.length) {
        throw new Error('Old donations changed while they were being removed');
      }
      return { reports: removed.count, donations: donations.count };
    },
    { timeout: 30_000 },
  );
}

async function removeJobRecords(client: PrismaClient, cutoff: Date) {
  const jobs = await client.scheduledJobRun.findMany({
    where: { scheduledAt: { lt: cutoff }, status: FINISHED_JOB },
    orderBy: { scheduledAt: 'asc' },
    take: JOBS_PER_RUN,
    select: { id: true },
  });
  if (jobs.length === 0) return 0;

  const ids = jobs.map(({ id }) => id);
  const [, , { count }] = await client.$transaction([
    client.reconciliationRun.deleteMany({ where: { jobId: { in: ids } } }),
    client.overdueRun.deleteMany({ where: { jobId: { in: ids } } }),
    client.scheduledJobRun.deleteMany({ where: { id: { in: ids } } }),
  ]);
  return count;
}

/** Job records serve every campaign, so they are kept for the one with the earliest cutoff. */
function jobRecordCutoff(cutoffs: Date[]) {
  return cutoffs.reduce((earliest, cutoff) => (cutoff < earliest ? cutoff : earliest));
}

/**
 * Removes donations a year after their campaign period ended, with their acknowledgement
 * reports and the scheduler's records of the time. Remittances, settlements and bank records
 * stay, so the ledger does not change. This cannot be undone.
 */
export async function removeOldDonations(client: PrismaClient) {
  const campaigns = await client.campaign.findMany({ select: { id: true, launchedAt: true } });
  const removed = { reports: 0, donations: 0, jobs: 0 };
  if (campaigns.length === 0) return removed;

  for (const campaign of campaigns) {
    const result = await removeReports(client, campaign.id, donationRemovalCutoff(campaign));
    removed.reports += result.reports;
    removed.donations += result.donations;
  }
  removed.jobs = await removeJobRecords(
    client,
    jobRecordCutoff(campaigns.map(donationRemovalCutoff)),
  );
  return removed;
}

/** What `removeOldDonations` would remove at a given time, from the data there is now. */
export async function previewOldDonationRemoval(client: PrismaClient, at: Date) {
  const stored = await client.campaign.findMany({
    orderBy: { id: 'asc' },
    select: { id: true, slug: true, launchedAt: true, endedAt: true },
  });
  const campaigns = [];
  for (const campaign of stored) {
    const cutoff = donationRemovalCutoff(campaignPeriodAt(campaign, at));
    const reports = removableReports(campaign.id, cutoff);
    const past = {
      partnership: { campaignId: campaign.id },
      acknowledgement: { closedAt: { lte: cutoff } },
    };
    const [removedReports, donations, live, followed, unfinished, all] = await Promise.all([
      client.acknowledgement.count({ where: reports }),
      client.donation.aggregate({
        where: { acknowledgement: reports },
        _count: true,
        _sum: { amount: true },
      }),
      client.donation.count({ where: { acknowledgement: reports, source: DonationSource.LIVE } }),
      client.donation.count({ where: { ...past, tracking: { some: {} } } }),
      client.donation.count({ where: { ...past, status: { not: DonationStatus.RELEASED } } }),
      client.donation.count({ where: past }),
    ]);
    campaigns.push({
      campaign: campaign.slug,
      cutoff,
      reports: removedReports,
      donations: donations._count,
      amount: donations._sum.amount ?? 0,
      madeByPeople: live,
      keptWithTheirReport: all - donations._count,
      followed,
      unfinished,
    });
  }
  const jobs =
    campaigns.length === 0
      ? 0
      : await client.scheduledJobRun.count({
          where: {
            scheduledAt: { lt: jobRecordCutoff(campaigns.map(({ cutoff }) => cutoff)) },
            status: FINISHED_JOB,
          },
        });
  return { campaigns, jobs };
}
