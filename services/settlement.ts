import { prisma } from '@/libraries/prisma';
import { formatTimestamp, getDate, getFutureDate, RM } from '@/libraries/utilities';
import { whatsapp } from './notification/messaging/utilities';
import {
  BankRecordStatus,
  DonationStatus,
  Ledger,
  SettlementScheduleStatus,
  SettlementStatus,
} from '@prisma/client';

// for settlement advice
export async function advise() {
  // total up remitted donations and group them by charity
  const tally = await prepare();

  // create and link settlement schedules
  const settlement = await scheduled(tally);

  // update status to notified
  // TODO: email charities and trustee
  return await issued(settlement);
}
async function prepare() {
  // get all charity partnerships and total up remitted donations by partnership
  const partnerships = await partners();
  const remitteds = await remitted();

  // tally the remitted donations for each charity through their partnerships
  return tally(partnerships, remitteds);
}
type Partnerships = Awaited<ReturnType<typeof partners>>;
async function partners() {
  // find all partnerships for settlement
  // TODO: query partnership instead
  const partners = await prisma.charity.findMany({
    where: {
      campaigns: {
        some: {
          partnerships: {
            some: {},
          },
        },
      },
    },
    select: {
      id: true,
      tag: true,
      campaigns: {
        select: {
          partnerships: {
            select: {
              id: true,
              service: {
                select: {
                  currency: true,
                  tag: true,
                  tagVersion: true,
                },
              },
            },
          },
        },
      },
    },
  });
  return partners.flatMap(({ id: charityId, tag: charityTag, campaigns }) =>
    campaigns.flatMap(({ partnerships }) =>
      partnerships.map(({ id: partnershipId, service }) => ({
        charityId,
        charityTag,
        partnershipId,
        serviceTag: service.tag,
        versionTag: service.tagVersion,
        currency: service.currency,
      })),
    ),
  );
}
type Remitteds = Awaited<ReturnType<typeof remitted>>;
async function remitted() {
  // group remitted donations by partnership
  return await prisma.donation.groupBy({
    by: ['partnershipId'],
    where: {
      status: DonationStatus.REMITTED,
    },
    _sum: {
      amount: true,
    },
    _count: true,
  });
}
type SettlementScheduleInput = {
  charityId: number;
  tag: string;
  amount: number;
  balance: number;
  count: number;
  createdAt: Date;
};
type Tally = Awaited<ReturnType<typeof tally>>;
function tally(partnerships: Partnerships, remitteds: Remitteds) {
  // initialise outputs
  // TODO: procedural to functional
  let inputs: (SettlementScheduleInput & { version: number })[] = [];
  let total = 0;
  let count = 0;
  const now = new Date();

  // go through all partnerships with remitted donations
  for (const {
    partnershipId: _id,
    _sum: { amount: _amount },
    _count,
  } of remitteds) {
    // don't tally partnerships with null amount
    // TODO: add guard what to do and find out why the amount is null
    if (!_amount) {
      continue;
    }

    // add numbers to settlement
    total += _amount;
    count += _count;

    // match the charity to the partnership
    // since prisma groupBy cannot select nested relationships
    const charityIdx = partnerships.findIndex(({ partnershipId }) => partnershipId === _id);
    if (charityIdx === -1) {
      continue;
    }
    const matched = partnerships[charityIdx];

    // accumulate if exists, otherwise add new charity schedule
    const scheduleIdx = inputs.findIndex(({ charityId }) => charityId === matched.charityId);
    if (scheduleIdx === -1) {
      inputs.push({
        charityId: matched.charityId,
        tag: ['DDL', matched.serviceTag, matched.charityTag, matched.currency].join('-'),
        amount: _amount,
        balance: _amount,
        count: _count,
        version: matched.versionTag,
        createdAt: now,
      });
    } else {
      inputs[scheduleIdx].amount += _amount;
      inputs[scheduleIdx].balance += _amount;
      inputs[scheduleIdx].count += _count;
    }
  }
  // primitives to create settlement and settlement schedules
  return {
    total,
    count,
    createdAt: now,
    settlementScheduleInputs: inputs.map(({ version, ...input }) => ({
      ...input,
      tag: [input.tag, input.amount, formatTimestamp(now), `V${version}`].join('-'),
    })),
  };
}
type ScheduledSettlement = Awaited<ReturnType<typeof scheduled>>;
async function scheduled(tally: Tally) {
  // create settlement based on the tallied remitted donations to the charity
  const scheduled = await prisma.settlement.create({
    data: {
      trusteeAccountId: 1,
      amount: tally.total,
      count: tally.count,
      dueBy: getFutureDate('0 3 * * *'),
      tag: ['PAY', 'KUL', 'MYR', tally.total, formatTimestamp(tally.createdAt), 'V0'].join('-'),
      createdAt: tally.createdAt,
      settlementSchedules: {
        createMany: {
          data: tally.settlementScheduleInputs,
        },
      },
    },
    select: {
      tag: true,
      settlementSchedules: {
        select: {
          tag: true,
          charityId: true,
        },
      },
    },
  });
  console.log('settlement created:');
  console.dir(scheduled);

  // link donation to settlement schedule
  for await (const schedule of scheduled.settlementSchedules) {
    const donations = await prisma.donation.updateMany({
      where: {
        partnership: {
          campaign: {
            charityId: schedule.charityId,
          },
        },
        status: DonationStatus.REMITTED,
      },
      data: {
        settlementScheduleTag: schedule.tag,
        status: DonationStatus.SCHEDULED,
      },
    });
    console.log('scheduled donation count:', donations.count);
  }
  return scheduled;
}
async function issued(settlement: ScheduledSettlement) {
  const issued = await prisma.settlement.update({
    where: {
      tag: settlement.tag,
    },
    data: {
      status: SettlementStatus.NOTIFIED,
      settlementSchedules: {
        updateMany: {
          where: {
            settlementTag: settlement.tag,
          },
          data: {
            status: SettlementScheduleStatus.NOTIFIED,
          },
        },
      },
    },
    select: {
      tag: true,
      settlementSchedules: {
        select: {
          tag: true,
        },
      },
    },
  });
  console.log('issued settlement:');
  console.dir(issued);
  return issued;
}

// for settlement reconciliation
export async function reconcile() {
  // get all unreconciled undebit
  const undebits = await undebit();
  console.log('unreconciled debits:');
  console.log(undebits);

  // get all unreconciled notified settlement schedules or with balance
  const unpays = await unpay();
  console.log('unreconciled settlement schedules:');
  console.log(unpays);

  // match undebits to unpays and update bank
  const recs = await match(undebits, unpays);

  // update settlement schedules based on matched records
  await balance(recs);

  // TODO: check for delays and incomplete settlements
}
type Undebits = Awaited<ReturnType<typeof undebit>>;
async function undebit() {
  return await prisma.bankRecord.findMany({
    where: {
      ledger: Ledger.DEBIT,
      status: BankRecordStatus.UNRECONCILED,
    },
  });
}
type Unpays = Awaited<ReturnType<typeof unpay>>;
async function unpay() {
  return await prisma.settlementSchedule.findMany({
    where: {
      OR: [
        { status: SettlementScheduleStatus.NOTIFIED },
        // { status: SettlementScheduleStatus.DELAYED },
        { balance: { gt: 0 } },
      ],
    },
  });
}
type Recs = Awaited<ReturnType<typeof match>>;
async function match(undebits: Undebits, unpays: Unpays) {
  // match undebits to unpays
  const recs = undebits.flatMap(({ id, amount, detailOne, detailTwo }) =>
    unpays
      .filter(({ tag }) => detailOne == tag || detailTwo == tag)
      .map(({ tag, balance }) => ({ id, tag, balance: balance - amount })),
  );
  console.log('matched records:');
  console.dir(recs);

  // save matched records
  const records = await prisma.settlementRecord.createMany({
    data: recs.map(({ id, tag }) => ({ id, tag })),
  });
  console.log('settlement schedule record count:', records.count);

  // update credit lines
  const credits = await prisma.bankRecord.updateMany({
    where: {
      id: { in: recs.flatMap(({ id }) => id) },
    },
    data: {
      status: BankRecordStatus.RECONCILED,
    },
  });
  console.log('reconciled debits count:', credits.count);
  return recs;
}
async function balance(recs: Recs) {
  // group settlement schedules by balance
  const balances = Map.groupBy(recs, (rec) => (rec.balance > 0 ? 'partial' : 'full'));
  console.log('balances:');
  console.dir(balances);

  // partition balances
  const partialBalances = balances.get('partial');
  const fullBalances = balances.get('full');

  if (partialBalances) {
    // update partial settlement schedules
    for await (const partialBalance of partialBalances) {
      const partial = await prisma.settlementSchedule.updateMany({
        where: {
          tag: partialBalance.tag,
          OR: [
            { status: SettlementScheduleStatus.NOTIFIED },
            // { status: SettlementScheduleStatus.DELAYED }
          ],
        },
        data: {
          balance: partialBalance.balance,
          // status: SettlementScheduleStatus.DELAYED,
        },
      });
      console.log('partial settlement schedules count:', partial.count);
    }
  }
  if (fullBalances) {
    // update full settlement schedules
    const full = await received(fullBalances.map(({ tag }) => tag));
    console.log('full settlement schedules:');
    console.dir(full);
  }

  return balances;
}
async function received(tags: string[]) {
  // update settlement schedules to received
  const received = await prisma.settlementSchedule.updateMany({
    where: {
      tag: { in: tags },
      OR: [
        { status: SettlementScheduleStatus.NOTIFIED },
        // { status: SettlementScheduleStatus.DELAYED }
      ],
    },
    data: {
      releasedAt: new Date(),
      balance: 0,
      status: SettlementScheduleStatus.RELEASED,
    },
  });
  console.log('settlement schedules received count:', received.count);

  // update settlements to received only if all settlement schedules are released
  const settlements = await prisma.settlement.updateMany({
    where: {
      settlementSchedules: {
        every: {
          tag: { in: tags },
          status: SettlementScheduleStatus.RELEASED,
        },
      },
    },
    data: {
      releasedAt: new Date(),
      status: SettlementStatus.RELEASED,
    },
  });
  console.log('settlements remitted count:', settlements.count);

  // update donations to released
  const donations = await prisma.donation.updateMany({
    where: {
      settlementSchedule: {
        tag: { in: tags },
        status: SettlementScheduleStatus.RELEASED,
      },
    },
    data: {
      status: DonationStatus.RELEASED,
    },
  });
  console.log('donations released count:', donations.count);

  // return settlement schedules that are now received
  const schedules = await prisma.settlementSchedule.findMany({
    where: {
      tag: { in: tags },
      status: SettlementScheduleStatus.RELEASED,
    },
  });

  // notify trackers
  await delivery(tags);
  return schedules;
}

// for reports
export type PayReceipt = Awaited<ReturnType<typeof receipt>>;
export async function receipt(tag: string) {
  const pay = await prisma.settlementSchedule.findUnique({
    where: {
      tag: tag,
    },
    select: {
      tag: true,
      status: true,
      amount: true,
      balance: true,
      createdAt: true,
      updatedAt: true,
      releasedAt: true,
      charity: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      settlementRecords: {
        select: {
          id: true,
          timestamp: true,
          bankRecord: {
            select: {
              amount: true,
            },
          },
        },
      },
    },
  });
  if (!pay) throw new Error(`Payment advice with tag ${tag} not found`);
  const amountReceived = pay.settlementRecords.reduce(
    (acc, record) => acc + record.bankRecord.amount,
    0,
  );
  const reconciliationTimestamp = getFutureDate('0 3 * * *', pay.createdAt);
  const previousReconciliationTimestamp = new Date(reconciliationTimestamp.getDate() - 1);
  return {
    ...pay,
    reconciliationTimestamp,
    previousReconciliationTimestamp,
    amountReceived,
  };
}
export type AdvReport = Awaited<ReturnType<typeof report>>;
export async function report({
  settlementTag,
  donationTag,
  page,
  take = 30,
}: {
  settlementTag: string;
  donationTag?: string;
  page?: number;
  take?: number;
}) {
  let donationPageNumber = 1;
  if (donationTag) {
    const donation = await prisma.donation.findUnique({
      where: {
        tag: donationTag,
        settlementScheduleTag: settlementTag,
      },
      select: {
        timestamp: true,
      },
    });
    if (donation) {
      const previousDonationsCount = await prisma.donation.count({
        where: {
          timestamp: {
            gte: donation.timestamp,
          },
          settlementScheduleTag: settlementTag,
        },
      });
      donationPageNumber = Math.ceil(previousDonationsCount / take);
    }
  }
  const queriedSettlement = await prisma.settlementSchedule.findUnique({
    where: {
      tag: settlementTag,
    },
    select: {
      tag: true,
      amount: true,
      count: true,
      createdAt: true,
      updatedAt: true,
      releasedAt: true,
      status: true,
      charity: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      donations: {
        select: {
          timestamp: true,
        },
        orderBy: {
          timestamp: 'asc',
        },
      },
    },
  });
  if (queriedSettlement === null) return null;
  const partnerships = await prisma.partnership.findMany({
    where: {
      donations: {
        some: {
          settlementScheduleTag: settlementTag,
        },
      },
    },
    select: {
      campaign: {
        select: {
          name: true,
        },
      },
      merchant: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      donations: {
        select: {
          tag: true,
          timestamp: true,
          amount: true,
        },
        where: {
          settlementScheduleTag: settlementTag,
        },
        take,
        skip: take * ((page || donationPageNumber) - 1),
        orderBy: {
          timestamp: 'desc',
        },
      },
    },
  });
  const { donations, ...settlement } = queriedSettlement;
  return {
    ...settlement,
    partnerships,
    donationCount: settlement.count,
    firstDonationTimestamp: donations[0]?.timestamp,
    lastDonationTimestamp: donations[settlement.count - 1]?.timestamp,
    donationPageNumber,
  };
}
export async function payment(tag: string) {
  return await prisma.settlement.findUnique({
    where: {
      tag,
    },
    select: {
      tag: true,
      amount: true,
      createdAt: true,
      updatedAt: true,
      releasedAt: true,
      status: true,
      settlementSchedules: {
        select: {
          tag: true,
          amount: true,
          charity: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });
}

// for settlement simulation
export async function simulate() {
  // collect schedules to pay
  const schedules = await pay();

  // simulate settlement
  const records = await prisma.bankRecord.createMany({
    data: schedules.flatMap(({ tag, amount }) => {
      return {
        bankAccountId: 1,
        ledger: Ledger.DEBIT,
        amount: amount,
        detailOne: tag,
      };
    }),
  });
  console.log('settlement count:', records.count);
  return records;
}
async function pay() {
  const schedules = await prisma.settlementSchedule.findMany({
    where: {
      status: SettlementStatus.NOTIFIED,
    },
    select: {
      tag: true,
      amount: true,
    },
  });
  console.log('settlement schedules to pay:');
  console.dir(schedules);
  return schedules;
}

// notification
type DeliveryDTO = {
  amount: number;
  charity: string;
  tag: string;
  context: string;
};
function message(to: string, delivery: DeliveryDTO) {
  return JSON.stringify({
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    context: {
      message_id: delivery.context,
    },
    type: 'template',
    template: {
      name: 'delivered',
      language: {
        code: 'en',
      },
      components: [
        {
          type: 'body',
          parameters: [
            {
              type: 'text',
              parameter_name: 'amount',
              text: RM(delivery.amount),
            },
            {
              type: 'text',
              parameter_name: 'charity',
              text: String(delivery.charity),
            },
          ],
        },
        {
          type: 'button',
          sub_type: 'URL',
          index: 0,
          parameters: [
            {
              type: 'text',
              text: delivery.tag,
            },
          ],
        },
      ],
    },
  });
}
async function delivery(tags: string[]) {
  const released = await prisma.donation.findMany({
    where: {
      settlementSchedule: {
        tag: { in: tags },
        status: SettlementScheduleStatus.RELEASED,
      },
      status: DonationStatus.RELEASED,
      tracking: {
        some: {},
      },
    },
    select: {
      tag: true,
      amount: true,
      timestamp: true,
      point: {
        select: {
          site: {
            select: {
              name: true,
              merchant: {
                select: {
                  slug: true,
                },
              },
            },
          },
        },
      },
      partnership: {
        select: {
          campaign: {
            select: {
              name: true,
              charity: {
                select: {
                  name: true,
                  slug: true,
                },
              },
            },
          },
        },
      },
      settlementSchedule: {
        select: {
          releasedAt: true,
        },
      },
      tracking: {
        select: {
          id: true,
          followingMessageId: true,
          timezone: true,
          user: {
            select: {
              phoneNumber: true,
            },
          },
        },
      },
    },
  });
  released.map((donation) => {
    if (!donation.settlementSchedule || !donation.settlementSchedule.releasedAt) {
      return;
    }
    donation.tracking.map((tracking) => {
      if (
        !tracking.user.phoneNumber ||
        !donation.settlementSchedule ||
        !donation.settlementSchedule.releasedAt
      ) {
        return;
      }
      const text = message(tracking.user.phoneNumber, {
        amount: donation.amount,
        charity: donation.partnership.campaign.charity.name ?? '',
        tag: String(tracking.id),
        context: tracking.followingMessageId ?? '',
      });
      return whatsapp(text);
    });
  });
  await prisma.settlementSchedule.updateMany({
    where: {
      tag: {
        in: tags,
      },
    },
    data: {
      status: SettlementScheduleStatus.ANNOUNCED,
    },
  });
}
