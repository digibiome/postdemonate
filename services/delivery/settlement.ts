import { DonationStatus } from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { stableID } from '@/domain/tags';
import { getNextOccurrence } from '@/system/scheduling/cron';
import { reconcileCharitySettlementCount } from '@/services/delivery/reconcilation';

export type SettlementAdvicePlanItem = {
  tag: string;
  charityId: number;
  charityTag: string;
  currency: 'MYR';
  amount: number;
  count: number;
  dueBy: string;
  donationIds: number[];
  remittanceTags: string[];
};

export type SettlementIssuancePlanData = {
  bankAccountId: number;
  paymentSchedule: null | {
    tag: string;
    scheduledJobId: string;
    currency: 'MYR';
    amount: number;
    count: number;
    createdAt: string;
  };
  advices: SettlementAdvicePlanItem[];
};

export async function prepareCharitySettlementIssuance(
  tx: TransactionClient,
  bankAccountId: number,
  timestamp: Date,
  scheduledJobId: string,
): Promise<SettlementIssuancePlanData> {
  const bankAccount = await tx.bankAccount.findUnique({
    where: { id: bankAccountId },
    select: {
      id: true,
      tag: true,
      trusteeships: {
        select: { service: { select: { id: true, tag: true, tagVersion: true, currency: true } } },
      },
    },
  });
  if (bankAccount === null) throw new Error(`Bank account ${bankAccountId} does not exist`);
  const [trusteeship] = bankAccount.trusteeships;
  if (trusteeship === undefined)
    throw new Error(`Bank account ${bankAccountId} has no trusteeship`);
  if (bankAccount.trusteeships.length !== 1) {
    throw new Error(
      'Settlement issuance currently requires exactly one service per trustee account',
    );
  }
  if (trusteeship.service.currency !== 'MYR') {
    throw new Error('Settlement issuance currently supports MYR only');
  }

  const donations = await tx.donation.findMany({
    where: {
      status: DonationStatus.REMITTED,
      settlementTag: null,
      partnership: { serviceId: trusteeship.service.id },
    },
    orderBy: { id: 'asc' },
    select: {
      id: true,
      amount: true,
      currency: true,
      acknowledgement: { select: { remittanceTag: true } },
      partnership: {
        select: {
          campaign: {
            select: {
              charity: {
                select: { id: true, tag: true, settlementDue: true },
              },
            },
          },
        },
      },
    },
  });

  const groups = new Map<
    number,
    {
      charityId: number;
      charityTag: string;
      settlementDue: string;
      amount: number;
      donationIds: number[];
      remittanceTags: Set<string>;
    }
  >();
  for (const donation of donations) {
    if (donation.currency !== 'MYR') throw new Error(`Donation ${donation.id} is not MYR`);
    const charity = donation.partnership.campaign.charity;
    if (charity.tag === null) throw new Error(`Charity ${charity.id} has no settlement tag`);
    const group = groups.get(charity.id) ?? {
      charityId: charity.id,
      charityTag: charity.tag,
      settlementDue: charity.settlementDue,
      amount: 0,
      donationIds: [],
      remittanceTags: new Set<string>(),
    };
    group.amount += donation.amount;
    group.donationIds.push(donation.id);
    group.remittanceTags.add(donation.acknowledgement.remittanceTag);
    groups.set(charity.id, group);
  }

  const advices = Array.from(groups.values())
    .sort((left, right) => left.charityId - right.charityId)
    .map((group) => ({
      tag: `ADV-${trusteeship.service.tag}-${group.charityTag}-${stableID(`${scheduledJobId}:${group.charityId}`, 7)}-V${trusteeship.service.tagVersion}`,
      charityId: group.charityId,
      charityTag: group.charityTag,
      currency: 'MYR' as const,
      amount: group.amount,
      count: group.donationIds.length,
      dueBy: getNextOccurrence(group.settlementDue, timestamp).toISOString(),
      donationIds: group.donationIds,
      remittanceTags: Array.from(group.remittanceTags).sort(),
    }));

  if (advices.length === 0) {
    return { bankAccountId, paymentSchedule: null, advices: [] };
  }
  return {
    bankAccountId,
    paymentSchedule: {
      tag: `PAY-${trusteeship.service.tag}-${bankAccount.tag}-${stableID(scheduledJobId, 7)}-V${trusteeship.service.tagVersion}`,
      scheduledJobId,
      currency: 'MYR',
      amount: advices.reduce((total, advice) => total + advice.amount, 0),
      count: advices.reduce((total, advice) => total + advice.count, 0),
      createdAt: timestamp.toISOString(),
    },
    advices,
  };
}

export async function issueCharitySettlements(
  tx: TransactionClient,
  plan: SettlementIssuancePlanData,
) {
  const payment = plan.paymentSchedule;
  if (payment === null) return;
  await tx.paymentSchedule.upsert({
    where: { tag: payment.tag },
    create: {
      ...payment,
      createdAt: new Date(payment.createdAt),
      trusteeAccountId: plan.bankAccountId,
    },
    update: {},
  });

  for (const advice of plan.advices) {
    await tx.settlement.upsert({
      where: { tag: advice.tag },
      create: {
        tag: advice.tag,
        trusteeAccountId: plan.bankAccountId,
        charityId: advice.charityId,
        paymentScheduleTag: payment.tag,
        currency: advice.currency,
        amount: advice.amount,
        balance: advice.amount,
        count: advice.count,
        createdAt: new Date(payment.createdAt),
        dueBy: new Date(advice.dueBy),
      },
      update: {},
    });
    for (const remittanceTag of advice.remittanceTags) {
      await tx.remittanceSettlement.upsert({
        where: {
          remittanceTag_settlementTag: { remittanceTag, settlementTag: advice.tag },
        },
        create: { remittanceTag, settlementTag: advice.tag },
        update: {},
      });
    }
    await tx.donation.updateMany({
      where: {
        id: { in: advice.donationIds },
        status: DonationStatus.REMITTED,
        settlementTag: null,
      },
      data: { settlementTag: advice.tag, status: DonationStatus.SCHEDULED },
    });
    const charity = await tx.charity.findUniqueOrThrow({
      where: { id: advice.charityId },
      select: { settlementAdviceCount: true },
    });
    await reconcileCharitySettlementCount(tx, advice.charityId, charity.settlementAdviceCount);
  }
}

function equalNumbers(left: number[], right: number[]) {
  return (
    JSON.stringify([...left].sort((a, b) => a - b)) ===
    JSON.stringify([...right].sort((a, b) => a - b))
  );
}

function equalStrings(left: string[], right: string[]) {
  return JSON.stringify([...left].sort()) === JSON.stringify([...right].sort());
}

export async function verifyCharitySettlementIssuance(
  tx: TransactionClient,
  plan: SettlementIssuancePlanData,
) {
  const payment = plan.paymentSchedule;
  if (payment === null) {
    if (plan.advices.length !== 0) throw new Error('Zero-work settlement plan contains advices');
    return;
  }
  const storedPayment = await tx.paymentSchedule.findUnique({
    where: { tag: payment.tag },
    include: { settlements: { orderBy: { tag: 'asc' } } },
  });
  if (
    storedPayment === null ||
    storedPayment.scheduledJobId !== payment.scheduledJobId ||
    storedPayment.trusteeAccountId !== plan.bankAccountId ||
    storedPayment.amount !== payment.amount ||
    storedPayment.count !== payment.count ||
    storedPayment.currency !== payment.currency ||
    storedPayment.createdAt.toISOString() !== payment.createdAt
  ) {
    throw new Error(`Payment schedule ${payment.tag} does not match its plan`);
  }
  if (
    !equalStrings(
      storedPayment.settlements.map(({ tag }) => tag),
      plan.advices.map(({ tag }) => tag),
    )
  ) {
    throw new Error(`Payment schedule ${payment.tag} has incorrect advices`);
  }

  for (const advice of plan.advices) {
    const stored = await tx.settlement.findUnique({
      where: { tag: advice.tag },
      include: {
        donations: { orderBy: { id: 'asc' }, select: { id: true, status: true } },
        remittanceSettlements: { select: { remittanceTag: true } },
      },
    });
    if (
      stored === null ||
      stored.paymentScheduleTag !== payment.tag ||
      stored.trusteeAccountId !== plan.bankAccountId ||
      stored.charityId !== advice.charityId ||
      stored.amount !== advice.amount ||
      stored.balance !== advice.amount ||
      stored.count !== advice.count ||
      stored.currency !== advice.currency ||
      stored.createdAt.toISOString() !== payment.createdAt ||
      stored.dueBy.toISOString() !== advice.dueBy
    ) {
      throw new Error(`Settlement advice ${advice.tag} does not match its plan`);
    }
    if (
      !equalNumbers(
        stored.donations.map(({ id }) => id),
        advice.donationIds,
      )
    ) {
      throw new Error(`Settlement advice ${advice.tag} has incorrect donations`);
    }
    if (stored.donations.some(({ status }) => status !== DonationStatus.SCHEDULED)) {
      throw new Error(`Settlement advice ${advice.tag} has unscheduled donations`);
    }
    if (
      !equalStrings(
        stored.remittanceSettlements.map(({ remittanceTag }) => remittanceTag),
        advice.remittanceTags,
      )
    ) {
      throw new Error(`Settlement advice ${advice.tag} has incorrect remittance provenance`);
    }
  }
}
