import {
  RemittanceCloseReason,
  RemittanceOpenReason,
  RemittanceStatus,
} from '@/database/resources/enums';
import type { PrismaClient } from '@/database/resources/client';
import { ID, stableID } from '@/domain/tags';
import { inTransaction, type Database, type Transaction } from '@/libraries/prisma';
import { closeAcknowledgementsByRemittanceTag } from '@/repositories/acknowledgement';
import { correctRemittanceCount } from '@/repositories/advice-count';
import { aggregateDonationsByRemittance } from '@/repositories/donation';
import { lockMerchant } from '@/repositories/merchant';
import {
  closeRemittance,
  supersedeRemittances,
  findOpenRemittancesByMerchantId,
  openRemittance,
  findRemittancesToBill,
  issueRemittance,
  lockRemittances,
  REMITTANCE_TO_ISSUE,
} from '@/repositories/remittance';
import {
  acknowledgementCloseReason,
  type ScheduledRemittanceDTO,
  type OpenRemittanceDetails,
} from '@/repositories/types';
import type { RemittanceIssuancePlanData } from '@/services/collection/types';
import { verifyMerchantForRemittanceAdvice } from '@/services/collection/verification';
import { equalStrings } from '@/services/delivery/utilities';
import { getNextOccurrence } from '@/system/scheduling/cron';

/**
 * Returns the remittance that takes in donations now, and closes the ones before it. Opens one
 * where there is none. All of it is saved together.
 */
export async function ensureOpenRemittance(client: PrismaClient, request: ScheduledRemittanceDTO) {
  return await inTransaction(client, async (tx) => {
    await lockMerchant(tx, request.merchantId);
    return await openCurrentRemittance(tx, request);
  });
}

/** `ensureOpenRemittance` for a transaction that has locked the merchant. */
export async function openCurrentRemittance(
  tx: Transaction,
  {
    merchantId,
    serviceTag = 'KUL',
    tagVersion = 0,
    scheduled = true,
    timestamp,
    scheduledJobId,
  }: ScheduledRemittanceDTO,
) {
  const merchant = await verifyMerchantForRemittanceAdvice(tx, merchantId);
  const remittanceAdviceCount = await correctRemittanceCount(
    tx,
    merchantId,
    merchant.remittanceAdviceCount,
  );
  const now = timestamp ?? new Date();
  const closedBy = getNextOccurrence(merchant.remittanceAdviceFrequency, now);
  const newRemittanceDetails: OpenRemittanceDetails = {
    merchantId,
    closedBy,
    dueBy: getNextOccurrence(merchant.remittanceDue, closedBy),
    createdAt: now,
    tag: `REM-${serviceTag}-${merchant.tag}-${scheduledJobId === undefined ? ID(remittanceAdviceCount + 1, 7) : stableID(scheduledJobId)}-V${tagVersion}`,
    scheduledJobId,
  };
  const latestRemittances = await findOpenRemittancesByMerchantId(tx, merchantId);
  let latestRemittance = latestRemittances[0];
  const supersededRemittances = latestRemittances.slice(1);
  if (latestRemittance === undefined) {
    latestRemittance = await openRemittance(tx, {
      ...newRemittanceDetails,
      openReason: scheduled ? RemittanceOpenReason.BOOTSTRAP : RemittanceOpenReason.SYSTEM_RECOVERY,
    });
  }
  if (latestRemittance.closedBy <= now && latestRemittance.closedAt === null) {
    await closeRemittance(
      tx,
      latestRemittance.tag,
      scheduled ? RemittanceCloseReason.SCHEDULED_ROTATION : RemittanceCloseReason.SYSTEM_RECOVERY,
      now,
    );
    latestRemittance = await openRemittance(tx, {
      ...newRemittanceDetails,
      openReason: scheduled
        ? RemittanceOpenReason.SCHEDULED_ROTATION
        : RemittanceOpenReason.SYSTEM_RECOVERY,
    });
  }
  if (supersededRemittances.length > 0) {
    const supersededTags = supersededRemittances.map(({ tag }) => tag);
    const { tag: latestTag } = latestRemittance;
    await lockRemittances(tx, supersededTags);
    // Before superseding, which moves the acknowledgements to the latest remittance.
    for (const tag of supersededTags) {
      await closeAcknowledgementsByRemittanceTag(
        tx,
        tag,
        acknowledgementCloseReason.get(RemittanceCloseReason.SUPERSEDED),
        now,
      );
    }
    await supersedeRemittances(tx, supersededTags, latestTag, now);
  }
  return latestRemittance;
}

/** Plans what a job will bill. Pass the sources to complete a plan that recorded only those. */
export async function prepareMerchantRemittanceIssuance(
  client: Database,
  {
    merchantId,
    timestamp,
    scheduledJobId,
    sourceRemittanceTags,
  }: {
    merchantId: number;
    timestamp: Date;
    scheduledJobId: string;
    sourceRemittanceTags?: string[];
  },
): Promise<RemittanceIssuancePlanData> {
  const merchant = await verifyMerchantForRemittanceAdvice(client, merchantId);
  return {
    merchantId,
    scheduledJobId,
    issuedAt: timestamp.toISOString(),
    sourceRemittanceTags:
      sourceRemittanceTags ??
      (await findRemittancesToBill(client, merchantId, timestamp)).map(({ tag }) => tag),
    supersedingRemittance: {
      tag: `REM-KUL-${merchant.tag}-${stableID(scheduledJobId)}-V0`,
      dueBy: getNextOccurrence(merchant.remittanceDue, timestamp).toISOString(),
    },
  };
}

/**
 * Applies the plan after the planned periods have closed. Returns the issued remittance, or
 * undefined when there is nothing to pay.
 */
export async function issueMerchantRemittance(tx: Transaction, plan: RemittanceIssuancePlanData) {
  const { merchantId, scheduledJobId, sourceRemittanceTags, supersedingRemittance } = plan;
  const issuedAt = new Date(plan.issuedAt);
  await lockMerchant(tx, merchantId);
  // Another job may have planned the same remittances. Whichever comes second finds them billed.
  await lockRemittances(tx, sourceRemittanceTags);
  const owed = await tx.remittance.findMany({
    where: { tag: { in: sourceRemittanceTags }, ...REMITTANCE_TO_ISSUE },
    select: { tag: true },
  });
  // Present only if an attempt from before issuing became one transaction was interrupted.
  const interrupted = await tx.remittance.findUnique({
    where: { tag: supersedingRemittance.tag },
  });

  if (interrupted === null) {
    if (owed.length === 0) return;
    if (owed.length === 1) {
      await tx.remittance.updateMany({
        where: { tag: owed[0].tag, scheduledJobId: null },
        data: { scheduledJobId },
      });
      return await issueRemittance(tx, owed[0].tag, issuedAt);
    }
  }

  let superseding =
    interrupted ??
    (await openRemittance(tx, {
      merchantId,
      tag: supersedingRemittance.tag,
      createdAt: issuedAt,
      closedBy: issuedAt, // it should be closed immediately
      dueBy: new Date(supersedingRemittance.dueBy),
      openReason: RemittanceOpenReason.SYSTEM_RECOVERY,
      scheduledJobId,
    }));
  if (superseding.status === RemittanceStatus.ISSUED) return superseding;
  if (superseding.status === RemittanceStatus.OPEN) {
    await supersedeRemittances(
      tx,
      owed.map(({ tag }) => tag),
      superseding.tag,
      issuedAt,
    );
    superseding = await closeRemittance(
      tx,
      superseding.tag,
      RemittanceCloseReason.SYSTEM_RECOVERY,
      issuedAt,
    );
  }
  if (superseding.amount === 0) return;
  return await issueRemittance(tx, superseding.tag, issuedAt);
}

/**
 * Checks the stored remittances against the plan, and returns how many it found. `issuedTag` is
 * null when nothing was owed.
 */
export async function verifyMerchantRemittanceIssuance(
  client: Database,
  plan: RemittanceIssuancePlanData,
  issuedTag: string | null,
) {
  const { merchantId, scheduledJobId, issuedAt, sourceRemittanceTags, supersedingRemittance } =
    plan;
  const sources = await client.remittance.findMany({
    where: { tag: { in: sourceRemittanceTags }, merchantId },
    include: { remittanceSupersessionsFrom: { select: { toRemittanceTag: true } } },
  });
  if (
    !equalStrings(
      sources.map(({ tag }) => tag),
      sourceRemittanceTags,
    )
  ) {
    throw new Error(`Planned remittances of ${scheduledJobId} are missing`);
  }

  const supersededTags: string[] = [];
  for (const source of sources) {
    if (source.tag === issuedTag) continue;
    switch (source.status) {
      case RemittanceStatus.OPEN:
        throw new Error(`Planned remittance ${source.tag} is still open`);
      case RemittanceStatus.CLOSED: {
        const { count } = await aggregateDonationsByRemittance(client, source.tag);
        if (source.amount !== 0 || count !== 0) {
          throw new Error(`Planned remittance ${source.tag} is owed but not issued`);
        }
        break;
      }
      case RemittanceStatus.SUPERSEDED: {
        const [supersession] = source.remittanceSupersessionsFrom;
        if (supersession === undefined) {
          throw new Error(`Superseded remittance ${source.tag} has no replacement`);
        }
        // Otherwise it was a duplicate open period, or another job billed it.
        if (supersession.toRemittanceTag === supersedingRemittance.tag) {
          supersededTags.push(source.tag);
        }
        break;
      }
      default:
        // Another job may have issued it, but not at this job's minute.
        if (source.issuedAt?.toISOString() === issuedAt) {
          throw new Error(`Remittance ${source.tag} was issued besides the result`);
        }
    }
  }

  const superseding = await client.remittance.findUnique({
    where: { tag: supersedingRemittance.tag },
    include: { remittanceSupersessionsTo: { select: { fromRemittanceTag: true } } },
  });
  if (issuedTag !== supersedingRemittance.tag) {
    const unused =
      superseding === null ||
      (superseding.status === RemittanceStatus.CLOSED && superseding.amount === 0);
    if (!unused || supersededTags.length > 0) {
      throw new Error(`Remittance ${supersedingRemittance.tag} is not the result of its job`);
    }
  } else if (
    superseding === null ||
    supersededTags.length === 0 ||
    !equalStrings(
      superseding.remittanceSupersessionsTo.map(({ fromRemittanceTag }) => fromRemittanceTag),
      supersededTags,
    ) ||
    superseding.scheduledJobId !== scheduledJobId ||
    superseding.openReason !== RemittanceOpenReason.SYSTEM_RECOVERY ||
    superseding.createdAt.toISOString() !== issuedAt ||
    superseding.dueBy.toISOString() !== supersedingRemittance.dueBy
  ) {
    throw new Error(`Superseding remittance ${supersedingRemittance.tag} does not match its plan`);
  }
  const expected = { sources: sourceRemittanceTags.length, issuedRemittances: issuedTag ? 1 : 0 };
  if (issuedTag === null) {
    return { expected, actual: { sources: sources.length, issuedRemittances: 0 } };
  }

  const issued = sources.find(({ tag }) => tag === issuedTag) ?? superseding;
  if (issued?.tag !== issuedTag) {
    throw new Error(`Issued remittance ${issuedTag} is not part of its plan`);
  }
  if (
    issued.merchantId !== merchantId ||
    issued.status !== RemittanceStatus.ISSUED ||
    issued.issuedAt?.toISOString() !== issuedAt ||
    // A period opened by a rotation job keeps the marker of that job.
    issued.scheduledJobId === null
  ) {
    throw new Error(`Issued remittance ${issuedTag} does not match its plan`);
  }
  const donations = await aggregateDonationsByRemittance(client, issuedTag);
  if (
    issued.amount === 0 ||
    issued.amount !== donations.amount ||
    issued.balance !== donations.amount ||
    issued.count !== donations.count
  ) {
    throw new Error(`Issued remittance ${issuedTag} does not match its donations`);
  }
  return { expected, actual: { sources: sources.length, issuedRemittances: 1 } };
}
