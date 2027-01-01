import {
  BankRecordStatus,
  DonationStatus,
  RemittanceStatus,
  SettlementStatus,
} from '@/database/resources/enums';
import { remittancesForTrusteeBankAccount } from '@/services/banking/verification';
import type { Database } from '@/libraries/prisma';
import type { Advice, Entry } from '@/services/banking/types';

// Money moves in two directions: merchants pay remittances into the trustee account, and the
// trustee pays settlements out of it. Matching payments and chasing late ones works the same for
// both, so that code is written once. This file holds everything in which the directions differ.

/** What a payment does to the remittance or settlement that it pays. */
type PaidAdvice = {
  balance: number;
  /** When the last payment arrived, or null while some of it is still owed. */
  paidAt: Date | null;
  reconciliationTag: string;
  /** The donations that count as paid once nothing is owed any more. */
  donationIds: number[];
};

type StoredAdvice = {
  balance: number;
  status: string;
  dueBy: Date;
  paidAt: Date | null;
  lastReconciliationTag: string | null;
};

type StoredDonation = {
  id: number;
  status: DonationStatus;
  adviceTag: string | null;
  paidAt: Date | null;
  lastReconciliationTag: string | null;
};

type EntryChange = {
  countedAt?: Date;
  status?: BankRecordStatus;
  matchAttemptCount?: number;
  updatedAt?: Date;
};

type EntryFilter = {
  id: { in: number[] } | number;
  status?: BankRecordStatus;
  matchAttemptCount?: number;
  countedAt?: { not: null };
};

/** The table of credits or debits, as far as reconciliation needs it. */
type EntryTable = {
  updateMany(args: { where: EntryFilter; data: EntryChange }): PromiseLike<unknown>;
  count(args: { where: EntryFilter }): PromiseLike<number>;
};

export type BankingSide = {
  /** The names that plans and messages use. */
  payment: 'credit' | 'debit';
  advice: 'Remittance' | 'Settlement';
  /**
   * Matches every tag the services issue: partner tags of any length, and numbers with or
   * without the `ID` prefix that `domain/tags.ts` gives advices opened outside a scheduled job.
   */
  tagPattern: RegExp;
  adviceStatus: { partial: string; paid: string; overdue: string; open: readonly string[] };
  paidDonationStatus: DonationStatus;

  entries: (client: Database) => EntryTable;
  /** The payments that no reconciliation has matched or given up on yet. */
  unreconciledEntries: (client: Database, bankAccountId: number) => Promise<Entry[]>;
  /** The payments that a reconciliation matched, with the advice that each one pays. */
  links: (
    client: Database,
    reconciliationTag: string,
  ) => Promise<{ entryId: number; adviceTag: string }[]>;
  /** Links payments to the advices they pay. A payment that has a link keeps it. */
  saveLinks: (
    client: Database,
    reconciliationTag: string,
    matched: [entryId: number, adviceTag: string][],
  ) => Promise<unknown>;

  /** What is still owed to or by a trustee account. */
  unpaidAdvices: (client: Database, bankAccountId: number) => Promise<Advice[]>;
  findAdvice: (client: Database, tag: string) => Promise<StoredAdvice | null>;
  countReconciledAdvices: (client: Database, reconciliationTag: string) => Promise<number>;
  savePaidAdvice: (client: Database, tag: string, paid: PaidAdvice) => Promise<void>;
  /** The donations that these advices pay for. */
  donationIds: (client: Database, adviceTags: string[]) => Promise<number[]>;
  findDonations: (client: Database, ids: number[]) => Promise<StoredDonation[]>;

  /** A merchant owes remittances, and a trustee account owes settlements. */
  overdueAdviceTags: (client: Database, ownerId: number, scheduledAt: Date) => Promise<string[]>;
  saveOverdueAdvice: (client: Database, tag: string) => Promise<void>;
  noticePrefix: 'RMD' | 'SMD';
  findNotice: (client: Database, noticeTag: string) => Promise<{ balance: number } | null>;
  latestNotice: (client: Database, adviceTag: string) => Promise<{ balance: number } | null>;
  createNotice: (
    client: Database,
    notice: { tag: string; adviceTag: string; balance: number },
  ) => Promise<unknown>;
};

const ENTRY_FIELDS = {
  id: true,
  amount: true,
  detailOne: true,
  detailTwo: true,
  createdAt: true,
  matchAttemptCount: true,
  countedAt: true,
} as const;

const ADVICE_FIELDS = { tag: true, amount: true, balance: true, dueBy: true } as const;

const OPEN_REMITTANCES = [
  RemittanceStatus.ISSUED,
  RemittanceStatus.PARTIAL,
  RemittanceStatus.INCOMPLETE,
];

const OPEN_SETTLEMENTS = [
  SettlementStatus.SCHEDULED,
  SettlementStatus.PARTIAL,
  SettlementStatus.INCOMPLETE,
];

function idsOf(records: { id: number }[]) {
  return records.map(({ id }) => id);
}

function tagsOf(records: { tag: string }[]) {
  return records.map(({ tag }) => tag);
}

/** Merchants pay remittances to the trustee. */
export const incoming: BankingSide = {
  payment: 'credit',
  advice: 'Remittance',
  tagPattern: /REM-[A-Za-z0-9]+-[A-Za-z0-9]+-(?:ID)?\d{7,12}-V\d+/,
  adviceStatus: {
    partial: RemittanceStatus.PARTIAL,
    paid: RemittanceStatus.RECEIVED,
    overdue: RemittanceStatus.DELAYED,
    open: OPEN_REMITTANCES,
  },
  paidDonationStatus: DonationStatus.REMITTED,

  entries: (client) => client.credit,
  unreconciledEntries: async (client, bankAccountId) =>
    await client.credit.findMany({
      where: {
        bankAccountId,
        status: BankRecordStatus.UNRECONCILED,
        creditReconciliations: { none: {} },
      },
      select: ENTRY_FIELDS,
      orderBy: { createdAt: 'asc' },
    }),
  links: async (client, reconciliationTag) =>
    (await client.creditReconciliation.findMany({ where: { reconciliationTag } })).map((link) => ({
      entryId: link.creditId,
      adviceTag: link.remittanceTag,
    })),
  saveLinks: async (client, reconciliationTag, matched) =>
    await client.creditReconciliation.createMany({
      data: matched.map(([creditId, remittanceTag]) => ({
        creditId,
        remittanceTag,
        reconciliationTag,
      })),
      skipDuplicates: true,
    }),

  unpaidAdvices: async (client, bankAccountId) =>
    await client.remittance.findMany({
      where: { balance: { gt: 0 }, ...remittancesForTrusteeBankAccount(bankAccountId) },
      select: ADVICE_FIELDS,
    }),
  findAdvice: async (client, tag) => {
    const remittance = await client.remittance.findUnique({ where: { tag } });
    return remittance && { ...remittance, paidAt: remittance.receivedAt };
  },
  countReconciledAdvices: async (client, reconciliationTag) =>
    await client.remittance.count({ where: { lastReconciliationTag: reconciliationTag } }),
  savePaidAdvice: async (client, tag, { balance, paidAt, reconciliationTag, donationIds }) => {
    const isPaid = balance <= 0;
    await client.remittance.update({
      where: { tag },
      data: {
        balance,
        status: isPaid ? RemittanceStatus.RECEIVED : RemittanceStatus.PARTIAL,
        lastReconciliationTag: reconciliationTag,
        receivedAt: paidAt,
      },
    });
    if (!isPaid) return;
    await client.donation.updateMany({
      where: { id: { in: donationIds }, acknowledgement: { remittanceTag: tag } },
      data: {
        status: DonationStatus.REMITTED,
        remittedAt: paidAt,
        lastReconciliationTag: reconciliationTag,
      },
    });
  },
  donationIds: async (client, adviceTags) =>
    idsOf(
      await client.donation.findMany({
        where: { acknowledgement: { remittanceTag: { in: adviceTags } } },
        orderBy: { id: 'asc' },
        select: { id: true },
      }),
    ),
  findDonations: async (client, ids) =>
    (
      await client.donation.findMany({
        where: { id: { in: ids } },
        include: { acknowledgement: { select: { remittanceTag: true } } },
      })
    ).map(({ acknowledgement, ...donation }) => ({
      ...donation,
      adviceTag: acknowledgement.remittanceTag,
      paidAt: donation.remittedAt,
    })),

  overdueAdviceTags: async (client, merchantId, scheduledAt) =>
    tagsOf(
      await client.remittance.findMany({
        where: {
          merchantId,
          balance: { gt: 0 },
          dueBy: { lt: scheduledAt },
          status: { in: OPEN_REMITTANCES },
        },
        orderBy: { tag: 'asc' },
        select: { tag: true },
      }),
    ),
  saveOverdueAdvice: async (client, tag) => {
    await client.remittance.update({
      where: { tag },
      data: { status: RemittanceStatus.DELAYED },
    });
    await client.donation.updateMany({
      where: {
        acknowledgement: { remittanceTag: tag },
        status: { in: [DonationStatus.ACKNOWLEDGED, DonationStatus.ISSUED] },
      },
      data: { status: DonationStatus.DELAYED },
    });
  },
  noticePrefix: 'RMD',
  findNotice: async (client, tag) =>
    await client.remittanceSupplementary.findUnique({ where: { tag } }),
  latestNotice: async (client, remittanceTag) =>
    await client.remittanceSupplementary.findFirst({
      where: { remittanceTag },
      orderBy: { createdAt: 'desc' },
    }),
  createNotice: async (client, { tag, adviceTag, balance }) =>
    await client.remittanceSupplementary.create({
      data: { tag, remittanceTag: adviceTag, balance },
    }),
};

/** The trustee pays settlements to charities. */
export const outgoing: BankingSide = {
  payment: 'debit',
  advice: 'Settlement',
  tagPattern: /ADV-[A-Za-z0-9]+-[A-Za-z0-9]+-(?:ID)?\d{7,12}-V\d+/,
  adviceStatus: {
    partial: SettlementStatus.PARTIAL,
    paid: SettlementStatus.RELEASED,
    overdue: SettlementStatus.PENDING,
    open: OPEN_SETTLEMENTS,
  },
  paidDonationStatus: DonationStatus.RELEASED,

  entries: (client) => client.debit,
  unreconciledEntries: async (client, bankAccountId) =>
    await client.debit.findMany({
      where: {
        bankAccountId,
        status: BankRecordStatus.UNRECONCILED,
        debitReconciliations: { none: {} },
      },
      select: ENTRY_FIELDS,
      orderBy: { createdAt: 'asc' },
    }),
  links: async (client, reconciliationTag) =>
    (await client.debitReconciliation.findMany({ where: { reconciliationTag } })).map((link) => ({
      entryId: link.debitId,
      adviceTag: link.settlementTag,
    })),
  saveLinks: async (client, reconciliationTag, matched) =>
    await client.debitReconciliation.createMany({
      data: matched.map(([debitId, settlementTag]) => ({
        debitId,
        settlementTag,
        reconciliationTag,
      })),
      skipDuplicates: true,
    }),

  unpaidAdvices: async (client, bankAccountId) =>
    await client.settlement.findMany({
      where: { trusteeAccountId: bankAccountId, balance: { gt: 0 } },
      select: ADVICE_FIELDS,
    }),
  findAdvice: async (client, tag) => {
    const settlement = await client.settlement.findUnique({ where: { tag } });
    return settlement && { ...settlement, paidAt: settlement.releasedAt };
  },
  countReconciledAdvices: async (client, reconciliationTag) =>
    await client.settlement.count({ where: { lastReconciliationTag: reconciliationTag } }),
  savePaidAdvice: async (client, tag, { balance, paidAt, reconciliationTag, donationIds }) => {
    const isPaid = balance <= 0;
    await client.settlement.update({
      where: { tag },
      data: {
        balance,
        status: isPaid ? SettlementStatus.RELEASED : SettlementStatus.PARTIAL,
        lastReconciliationTag: reconciliationTag,
        releasedAt: paidAt,
        donations: isPaid
          ? {
              updateMany: {
                where: { id: { in: donationIds } },
                data: {
                  status: DonationStatus.RELEASED,
                  releasedAt: paidAt,
                  lastReconciliationTag: reconciliationTag,
                },
              },
            }
          : undefined,
      },
    });
  },
  donationIds: async (client, adviceTags) =>
    idsOf(
      await client.donation.findMany({
        where: { settlementTag: { in: adviceTags } },
        orderBy: { id: 'asc' },
        select: { id: true },
      }),
    ),
  findDonations: async (client, ids) =>
    (await client.donation.findMany({ where: { id: { in: ids } } })).map((donation) => ({
      ...donation,
      adviceTag: donation.settlementTag,
      paidAt: donation.releasedAt,
    })),

  overdueAdviceTags: async (client, trusteeAccountId, scheduledAt) =>
    tagsOf(
      await client.settlement.findMany({
        where: {
          trusteeAccountId,
          balance: { gt: 0 },
          dueBy: { lt: scheduledAt },
          status: { in: OPEN_SETTLEMENTS },
        },
        orderBy: { tag: 'asc' },
        select: { tag: true },
      }),
    ),
  saveOverdueAdvice: async (client, tag) => {
    await client.settlement.update({
      where: { tag },
      data: { status: SettlementStatus.PENDING },
    });
    await client.donation.updateMany({
      where: { settlementTag: tag, status: DonationStatus.SCHEDULED },
      data: { status: DonationStatus.PENDING },
    });
  },
  noticePrefix: 'SMD',
  findNotice: async (client, tag) =>
    await client.settlementSupplementary.findUnique({ where: { tag } }),
  latestNotice: async (client, settlementTag) =>
    await client.settlementSupplementary.findFirst({
      where: { settlementTag },
      orderBy: { createdAt: 'desc' },
    }),
  createNotice: async (client, { tag, adviceTag, balance }) =>
    await client.settlementSupplementary.create({
      data: { tag, settlementTag: adviceTag, balance },
    }),
};
