import { prisma } from '@/libraries/globals';
import {
  formatAmount,
  formatTimestamp,
  getDate,
  getDateTimeLocale,
  getFutureDate,
  RM,
  whatsapp,
} from '@/libraries/utilities';
import {
  AcknowledgementStatus,
  BankRecordStatus,
  DonationStatus,
  Ledger,
  RemittanceStatus,
} from '@prisma/client';
import { compile, issued } from './acknowledgment';

// for remittance advice
type RemittanceAdviceDTO = {
  merchantId: number;
  remittanceDue: string;
  serviceTag: string | null;
  merchantTag: string | null;
  serviceTagVersion: number;
};
export async function advise(remittanceAdviceDTO: RemittanceAdviceDTO) {
  // total up acks
  const { amount, count } = await compile(remittanceAdviceDTO.merchantId);
  const now = new Date();
  const rem = await prisma.remittance.create({
    data: {
      merchantId: remittanceAdviceDTO.merchantId,
      tag: [
        'REM',
        remittanceAdviceDTO.serviceTag,
        remittanceAdviceDTO.merchantTag,
        formatTimestamp(now),
        `V${remittanceAdviceDTO.serviceTagVersion}`,
      ].join('-'),
      amount: amount || 0,
      balance: amount || 0,
      count: count || 0,
      dueBy: getFutureDate(remittanceAdviceDTO.remittanceDue, now),
      createdAt: now,
      // shortcut to notify parties
      status: RemittanceStatus.NOTIFIED,
    },
    select: {
      tag: true,
    },
  });
  console.log('remittance advised:');
  console.dir(rem);

  // link remittance to acknowledgements and donations
  await issued(remittanceAdviceDTO.merchantId, rem.tag);
  return rem;
}

// for remittance reconciliation
export async function reconcile() {
  // get all unreconciled credits
  const uncredits = await uncredit();
  console.log('unreconciled credits:');
  console.dir(uncredits);

  // get all unreconciled notified rems, delayed rems, or with balance
  const unrems = await unrem();
  console.log('unreconciled notified remittances:');
  console.dir(unrems);

  // match uncredits to unrems and update bank
  const recs = await match(uncredits, unrems);

  // update rems based on matched records
  await balance(recs);

  // check for delays
  await delayed();
}
type Uncredits = Awaited<ReturnType<typeof uncredit>>;
async function uncredit() {
  return await prisma.bankRecord.findMany({
    where: {
      ledger: Ledger.CREDIT,
      status: BankRecordStatus.UNRECONCILED,
    },
    select: {
      id: true,
      amount: true,
      detailOne: true,
      detailTwo: true,
    },
  });
}
type Unrems = Awaited<ReturnType<typeof unrem>>;
async function unrem() {
  return prisma.remittance.findMany({
    where: {
      OR: [
        { status: RemittanceStatus.NOTIFIED },
        { status: RemittanceStatus.DELAYED },
        { balance: { gt: 0 } },
      ],
    },
    select: {
      tag: true,
      amount: true,
      balance: true,
      dueBy: true,
    },
  });
}
type Recs = Awaited<ReturnType<typeof match>>;
async function match(uncredits: Uncredits, unrems: Unrems) {
  // match uncredits to unrems
  const recs = uncredits.flatMap(({ id, amount, detailOne, detailTwo }) =>
    unrems
      .filter(({ tag }) => detailOne == tag || detailTwo == tag)
      .map(({ tag, balance }) => ({ id, tag, balance: balance - amount })),
  );
  console.log('matched records:');
  console.dir(recs);

  // save matched records
  const records = await prisma.remittanceRecord.createMany({
    data: recs.map(({ id, tag }) => ({ id, tag })),
  });
  console.log('rem record count:', records.count);

  // update credit lines
  const credits = await prisma.bankRecord.updateMany({
    where: {
      id: { in: recs.flatMap(({ id }) => id) },
    },
    data: {
      status: BankRecordStatus.RECONCILED,
    },
  });
  console.log('reconciled credits count:', credits.count);
  return recs;
}
async function balance(recs: Recs) {
  // group rems by balance
  const balances = Map.groupBy(recs, (rec) => (rec.balance > 0 ? 'partial' : 'full'));
  console.log('balances:');
  console.dir(balances);

  // partition balances
  const partialBalances = balances.get('partial');
  const fullBalances = balances.get('full');

  if (partialBalances) {
    // update partial rems
    for await (const partialBalance of partialBalances) {
      const partial = await prisma.remittance.updateMany({
        where: {
          tag: partialBalance.tag,
          OR: [{ status: RemittanceStatus.NOTIFIED }, { status: RemittanceStatus.DELAYED }],
        },
        data: {
          balance: partialBalance.balance,
          status: RemittanceStatus.DELAYED,
        },
      });
      console.log('partial rems count:', partial.count);
    }
  }

  if (fullBalances) {
    // update full rems
    const full = await received(fullBalances.map(({ tag }) => tag));
    console.log('full rems:');
    console.dir(full);
  }

  return balances;
}
async function received(tags: string[]) {
  // update rems to received
  const received = await prisma.remittance.updateMany({
    where: {
      tag: { in: tags },
      OR: [{ status: RemittanceStatus.NOTIFIED }, { status: RemittanceStatus.DELAYED }],
    },
    data: {
      balance: 0,
      receivedAt: new Date(),
      status: RemittanceStatus.RECEIVED,
    },
  });
  console.log('remittances received count:', received.count);

  // update acks to received
  const acks = await prisma.acknowledgement.updateMany({
    where: {
      remittance: {
        tag: { in: tags },
        status: RemittanceStatus.RECEIVED,
      },
    },
    data: {
      status: AcknowledgementStatus.REMITTED,
    },
  });
  console.log('acknowledgements remitted count:', acks.count);

  // update donations to remitted
  const donations = await prisma.donation.updateMany({
    where: {
      acknowledgement: {
        remittance: {
          tag: { in: tags },
          status: RemittanceStatus.RECEIVED,
        },
      },
    },
    data: {
      status: DonationStatus.REMITTED,
    },
  });
  console.log('donations remitted count:', donations.count);

  // update trackers
  await reception(tags);

  // return remittances that are now received
  return await prisma.remittance.findMany({
    where: {
      tag: { in: tags },
      status: RemittanceStatus.RECEIVED,
    },
  });
}

// for remittance supplementary
async function delayed() {
  // mark delayed rems based on due date
  const dues = await prisma.remittance.updateMany({
    where: {
      dueBy: {
        lte: new Date(),
      },
      OR: [{ status: RemittanceStatus.NOTIFIED }, { status: RemittanceStatus.DELAYED }],
    },
    data: {
      status: RemittanceStatus.DELAYED,
    },
  });
  console.log('delayed remittances count:', dues.count);

  // mark delayed donations
  const dons = await prisma.donation.updateMany({
    where: {
      acknowledgement: {
        remittance: {
          status: RemittanceStatus.DELAYED,
        },
      },
    },
    data: {
      status: DonationStatus.DELAYED,
    },
  });
  console.log('delayed donations count:', dons.count);

  // find all delayed remittances to create supplementary
  const delays = await prisma.remittance.findMany({
    where: {
      status: RemittanceStatus.DELAYED,
    },
    select: {
      tag: true,
      currency: true,
      balance: true,
      dueBy: true,
      merchant: {
        select: {
          id: true,
          name: true,
          slug: true,
          tag: true,
        },
      },
      acknowledgements: {
        select: {
          partnership: {
            select: {
              service: {
                select: {
                  tag: true,
                  tagVersion: true,
                },
              },
            },
          },
        },
      },
      remittanceRecords: {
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
  const supps = await prisma.remittanceSupplementary.createMany({
    data: delays.flatMap(({ tag, currency, balance, acknowledgements, merchant }) => ({
      remittanceTag: tag,
      tag: [
        'SUPP',
        acknowledgements[0].partnership.service.tag,
        merchant.tag,
        currency,
        formatAmount(balance),
        formatTimestamp(new Date()),
        `V${acknowledgements[0].partnership.service.tagVersion}`,
      ].join('-'),
      balance,
    })),
  });
  console.log('supplementary remittances created:', supps.count);

  // notify trackers
  await late(delays.flatMap(({ tag }) => tag));

  return supps;
}

// for reports
export async function receipt(tag: string) {
  return await prisma.remittance.findUnique({
    where: {
      tag,
    },
    select: {
      tag: true,
      status: true,
      amount: true,
      balance: true,
      createdAt: true,
      updatedAt: true,
      receivedAt: true,
      merchant: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      remittanceRecords: {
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
}
export async function report(tag: string) {
  const rem = await prisma.remittance.findUnique({
    where: {
      tag,
    },
    select: {
      tag: true,
      count: true,
      amount: true,
      status: true,
      dueBy: true,
      updatedAt: true,
      createdAt: true,
      merchant: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      acknowledgements: {
        orderBy: {
          createdAt: 'desc',
        },
        select: {
          tag: true,
          createdAt: true,
          closedAt: true,
          amount: true,
          partnership: {
            select: {
              campaign: {
                select: {
                  name: true,
                  tag: true,
                  charity: {
                    select: {
                      id: true,
                      slug: true,
                      name: true,
                      tag: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!rem) {
    throw new Error(`Remittance with tag ${tag} not found`);
  }
  const acksByDate = rem.acknowledgements.reduce(
    (groups, ack) => {
      const charityTag = String(ack.partnership.campaign.charity.tag);
      const charityName = ack.partnership.campaign.charity.name || 'Charity';
      const charitySlug = ack.partnership.campaign.charity.slug || 'charity';
      const campaignTag = ack.partnership.campaign.tag || 'CAMPAIGN';
      const campaignName = ack.partnership.campaign.name || 'Campaign';
      const date = getDate(ack.createdAt);
      if (!groups[charityTag]) {
        groups[charityTag] = {
          charityId: ack.partnership.campaign.charity.id,
          charityName,
          charitySlug,
          campaigns: {},
        };
      }
      if (!groups[charityTag].campaigns[campaignTag]) {
        groups[charityTag].campaigns[campaignTag] = {
          campaignName,
          dates: {},
        };
      }
      if (!groups[charityTag].campaigns[campaignTag].dates[date]) {
        groups[charityTag].campaigns[campaignTag].dates[date] = [];
      }
      groups[charityTag].campaigns[campaignTag].dates[date].push(ack);
      return groups;
    },
    {} as {
      [charityTag: string]: {
        charityId: number;
        charityName: string;
        charitySlug: string;
        campaigns: {
          [campaignTag: string]: {
            campaignName: string;
            dates: {
              [date: string]: Array<(typeof rem.acknowledgements)[0]>;
            };
          };
        };
      };
    },
  );
  return {
    ...rem,
    acknowledgementCount: rem.acknowledgements.length,
    acknowledgementStart: rem.acknowledgements[0]?.createdAt || new Date(),
    acknowledgementEnd:
      rem.acknowledgements[rem.acknowledgements.length - 1]?.closedAt || new Date(),
    acknowledgements: acksByDate,
  };
}
export async function supplement(tag: string) {
  return await prisma.remittanceSupplementary.findUnique({
    where: {
      tag,
    },
    select: {
      tag: true,
      createdAt: true,
      remittance: {
        select: {
          tag: true,
          count: true,
          amount: true,
          status: true,
          dueBy: true,
          balance: true,
          createdAt: true,
          updatedAt: true,
          merchant: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          acknowledgements: {
            select: {
              tag: true,
              createdAt: true,
              updatedAt: true,
              closedAt: true,
              amount: true,
              donations: {
                select: {
                  tag: true,
                  amount: true,
                  timestamp: true,
                },
              },
            },
          },
        },
      },
    },
  });
}

// for remittance simulation
export async function simulate(merchantId: number) {
  // collect rems to pay
  const rems = await collect(merchantId);

  // simulate remittance
  // use tag as ref
  const records = await prisma.bankRecord.createMany({
    data: rems.flatMap(({ tag, _sum: { amount } }) => {
      return {
        bankAccountId: 1,
        ledger: Ledger.CREDIT,
        amount: amount || 0,
        detailOne: tag,
      };
    }),
  });
  console.log('remittance count:', records.count);
  return records;
}
async function collect(merchantId: number) {
  const rems = await prisma.remittance.groupBy({
    by: ['tag'],
    _sum: {
      amount: true,
      count: true,
    },
    where: {
      merchantId: merchantId,
      OR: [{ status: RemittanceStatus.NOTIFIED }, { status: RemittanceStatus.DELAYED }],
    },
  });
  console.log('remittances to collect:');
  console.dir(rems);
  return rems;
}

// remittance notification
type ReceptionDTO = {
  tag: string;
  amount: string;
  timestamp: string;
  merchant: string;
  campaign: string;
  charity: string;
  status: string;
};
function message(to: string, reception: ReceptionDTO) {
  return JSON.stringify({
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'template',
    template: {
      name: 'remitted',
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
              text: `${reception.amount}`,
            },
            {
              type: 'text',
              parameter_name: 'timestamp',
              text: `${reception.timestamp}`,
            },
            {
              type: 'text',
              parameter_name: 'merchant',
              text: `${reception.merchant}`,
            },
            {
              type: 'text',
              parameter_name: 'campaign',
              text: `${reception.campaign}`,
            },
            {
              type: 'text',
              parameter_name: 'charity',
              text: `${reception.charity}`,
            },
            {
              type: 'text',
              parameter_name: 'status',
              text: `${reception.status}`,
            },
          ],
        },
        {
          type: 'button',
          sub_type: 'URL',
          index: 0,
          parameters: [{ type: 'text', text: `${reception.tag}` }],
        },
      ],
    },
  });
}
async function reception(tags: string[]) {
  const received = await prisma.donation.findMany({
    where: {
      acknowledgement: {
        remittance: {
          tag: {
            in: tags,
          },
          status: RemittanceStatus.RECEIVED,
        },
      },
      status: DonationStatus.REMITTED,
      tracking: {
        some: {},
      },
    },
    select: {
      tag: true,
      amount: true,
      timestamp: true,
      dueRelease: true,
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
          updatedAt: true,
        },
      },
      tracking: {
        select: {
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
  received.map((donation) => {
    donation.tracking.map((tracking) => {
      if (!tracking.user.phoneNumber) {
        return;
      }
      const text = message(tracking.user.phoneNumber, {
        tag: donation.tag,
        amount: RM(donation.amount),
        timestamp: getDateTimeLocale(donation.timestamp, tracking.timezone),
        merchant: donation.point.site.name ?? '',
        campaign: donation.partnership.campaign.name ?? '',
        charity: donation.partnership.campaign.charity.name ?? '',
        status: `We will let you know once the donation has been released tentatively at ${getDateTimeLocale(
          donation.dueRelease,
          tracking.timezone,
        )}`,
      });
      return whatsapp(text);
    });
  });
  await prisma.remittance.updateMany({
    where: {
      tag: { in: tags },
      status: RemittanceStatus.RECEIVED,
    },
    data: {
      status: RemittanceStatus.ANNOUNCED,
    },
  });
}

// delayed notification
type DelayDTO = {
  tag: string;
  amount: string;
  timestamp: string;
  merchant: string;
  campaign: string;
  charity: string;
  status: string;
};
function alert(to: string, delay: DelayDTO) {
  return JSON.stringify({
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'template',
    template: {
      name: 'delayed',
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
              text: `${delay.amount}`,
            },
            {
              type: 'text',
              parameter_name: 'timestamp',
              text: `${delay.timestamp}`,
            },
            {
              type: 'text',
              parameter_name: 'merchant',
              text: `${delay.merchant}`,
            },
            {
              type: 'text',
              parameter_name: 'campaign',
              text: `${delay.campaign}`,
            },
            {
              type: 'text',
              parameter_name: 'charity',
              text: `${delay.charity}`,
            },
            {
              type: 'text',
              parameter_name: 'status',
              text: `${delay.status}`,
            },
          ],
        },
        {
          type: 'button',
          sub_type: 'URL',
          index: 0,
          parameters: [{ type: 'text', text: `${delay.tag}` }],
        },
      ],
    },
  });
}
async function late(tags: string[]) {
  const received = await prisma.donation.findMany({
    where: {
      acknowledgement: {
        remittance: {
          tag: {
            in: tags,
          },
          status: RemittanceStatus.DELAYED,
        },
      },
      status: DonationStatus.DELAYED,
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
          service: {
            select: {
              trusteeships: {
                select: {
                  bankAccount: {
                    select: {
                      remittanceReconciliationFrequency: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
      settlementSchedule: {
        select: {
          updatedAt: true,
        },
      },
      tracking: {
        select: {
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
  received.map((donation) => {
    donation.tracking.map((tracking) => {
      if (!tracking.user.phoneNumber) {
        return;
      }
      const text = alert(tracking.user.phoneNumber, {
        tag: donation.tag ?? '',
        amount: RM(donation.amount ?? 0),
        timestamp: getDateTimeLocale(donation.timestamp, tracking.timezone),
        merchant: donation.point.site.name ?? '',
        campaign: donation.partnership.campaign.name ?? '',
        charity: donation.partnership.campaign.charity.name ?? '',
        status: `We will let you know once the donation remittance has been confirmed tentatively at ${getDateTimeLocale(
          getFutureDate(
            donation.partnership.service.trusteeships[0].bankAccount
              ?.remittanceReconciliationFrequency || '0 0,12 * * *',
            new Date(),
          ),
          tracking.timezone,
        )}`,
      });
      return whatsapp(text);
    });
  });
}
