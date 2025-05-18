import { prisma } from '@/libraries/globals';
import {
  BankRecordStatus,
  DonationStatus,
  Ledger,
  SettlementScheduleStatus,
  SettlementStatus,
} from '@prisma/client';
import { notifyDelivery } from './tracking';
import { getDateTimeLocale, RM } from '@/libraries/utilities';

export async function receipt(settlementScheduleId: number) {
  return await prisma.settlementSchedule.findUnique({
    where: {
      id: settlementScheduleId,
    },
    select: {
      id: true,
      status: true,
      amount: true,
      updatedAt: true,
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
}
export async function reconcile() {
  const unreconciledBankRecords = await prisma.bankRecord.findMany({
    where: {
      ledger: Ledger.DEBIT,
      status: BankRecordStatus.UNRECONCILED,
    },
  });
  const unreconciledSettlementSchedules = await prisma.settlementSchedule.findMany({
    where: {
      status: SettlementScheduleStatus.NOTIFIED,
    },
  });

  const reconciledRecords = unreconciledBankRecords.flatMap(
    ({ id: recordId, detailOne, detailTwo }) =>
      unreconciledSettlementSchedules
        .filter(({ id: scheduleId }) =>
          `${detailOne || ''}${detailTwo || ''}`.includes(`${scheduleId}`),
        )
        .map(({ id: scheduleId }) => ({
          id: recordId,
          settlementScheduleId: scheduleId,
        })),
  );
  await prisma.settlementRecord.createMany({
    data: reconciledRecords,
  });
  await prisma.bankRecord.updateMany({
    where: {
      id: {
        in: reconciledRecords.flatMap(({ id }) => id),
      },
    },
    data: {
      status: BankRecordStatus.RECONCILED,
    },
  });
  await prisma.settlementSchedule.updateMany({
    where: {
      id: {
        in: reconciledRecords.flatMap(({ settlementScheduleId }) => settlementScheduleId),
      },
    },
    data: {
      status: SettlementScheduleStatus.RELEASED,
    },
  });
  await prisma.settlement.updateMany({
    where: {
      settlementSchedules: {
        some: {
          id: {
            in: reconciledRecords.flatMap(({ settlementScheduleId }) => settlementScheduleId),
          },
        },
      },
    },
    data: {
      status: SettlementStatus.RELEASED,
    },
  });
  const releasedDonations = await prisma.donation.findMany({
    where: {
      settlementScheduleId: {
        in: reconciledRecords.flatMap(({ settlementScheduleId }) => settlementScheduleId),
      },
      status: DonationStatus.SCHEDULED,
    },
    select: {
      id: true,
      amount: true,
      timestamp: true,
      settlementSchedule: {
        select: {
          settlement: {
            select: {
              updatedAt: true,
            },
          },
        },
      },
      tracking: {
        select: {
          user: {
            select: {
              phoneNumber: true,
            },
          },
        },
      },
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
    },
  });
  await prisma.donation.updateMany({
    where: {
      id: {
        in: releasedDonations.flatMap(({ id }) => id),
      },
    },
    data: {
      status: DonationStatus.RELEASED,
    },
  });
  releasedDonations.map((donation) => {
    donation.tracking.map((tracking) => {
      notifyDelivery({
        phoneNumber: tracking.user.phoneNumber ?? '',
        donation: {
          amount: RM(donation.amount),
          timestamp: getDateTimeLocale(donation.timestamp),
          merchant: donation.point.site.name ?? '',
          merchantSlug: donation.point.site.merchant.slug ?? '',
          campaign: donation.partnership.campaign.name ?? '',
          charity: donation.partnership.campaign.charity.name ?? '',
          charitySlug: donation.partnership.campaign.charity.slug ?? '',
          releasedAt: getDateTimeLocale(donation.settlementSchedule?.settlement.updatedAt),
        },
      });
    });
  });
}

export async function report(settlementScheduleId: number) {
  return await prisma.settlementSchedule.findUnique({
    where: {
      id: settlementScheduleId,
    },
    select: {
      id: true,
      amount: true,
      count: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      charity: {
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
      },
    },
  });
}
export async function advice(settlementId: number) {
  return await prisma.settlement.findUnique({
    where: {
      id: settlementId,
    },
    select: {
      id: true,
      amount: true,
      createdAt: true,
      updatedAt: true,
      status: true,
      settlementSchedules: {
        select: {
          id: true,
          amount: true,
          charity: {
            select: {
              name: true,
              id: true,
            },
          },
        },
      },
    },
  });
}
export async function schedule() {
  const { settlementTotal, settlementCount, settlementScheduleInput } = await prepareSchedules();
  const { id: settlementId, settlementSchedules } = await prisma.settlement.create({
    data: {
      trusteeAccountId: 1,
      amount: settlementTotal,
      count: settlementCount,
      settlementSchedules: {
        createMany: {
          data: settlementScheduleInput,
        },
      },
    },
    select: {
      id: true,
      settlementSchedules: {
        select: {
          id: true,
          charityId: true,
        },
      },
    },
  });

  await Promise.all(
    settlementSchedules.map(async (settlementSchedule) => await linkDonations(settlementSchedule)),
  );
  await notify(settlementId);
}

export async function simulate() {
  const settlementSchedules = await prisma.settlementSchedule.findMany({
    where: {
      status: SettlementStatus.NOTIFIED,
    },
    select: {
      id: true,
      amount: true,
    },
  });
  await prisma.bankRecord.createMany({
    data: settlementSchedules.flatMap(({ id, amount }) => {
      return {
        bankAccountId: 1,
        ledger: Ledger.DEBIT,
        amount: amount,
        detailOne: `${id}`,
      };
    }),
  });
}

async function getCharitiesWithPartnerships() {
  const charities = await prisma.charity.findMany({
    select: {
      id: true,
      campaigns: {
        select: {
          partnerships: {
            select: {
              id: true,
            },
          },
        },
      },
    },
  });
  return charities.flatMap(({ id: charityId, campaigns }) =>
    campaigns.flatMap(({ partnerships }) =>
      partnerships.map(({ id: partnershipId }) => ({
        charityId,
        partnershipId,
      })),
    ),
  );
}

async function linkDonations({ id, charityId }: { id: number; charityId: number }) {
  await prisma.donation.updateMany({
    where: {
      partnership: {
        campaign: {
          charityId: charityId,
        },
      },
      status: DonationStatus.REMITTED,
    },
    data: {
      settlementScheduleId: id,
      status: DonationStatus.SCHEDULED,
    },
  });
}

async function notify(settlementId: number) {
  await prisma.settlement.update({
    where: {
      id: settlementId,
    },
    data: {
      status: SettlementStatus.NOTIFIED,
      settlementSchedules: {
        updateMany: {
          where: {
            settlementId: settlementId,
          },
          data: {
            status: SettlementScheduleStatus.NOTIFIED,
          },
        },
      },
    },
  });
}

async function prepareSchedules() {
  const charitiesPartnerships = await getCharitiesWithPartnerships();
  const donationGroups = await totalRemittedDonations();

  let settlementScheduleInput: { charityId: number; amount: number; count: number }[] = [];
  let settlementTotal = 0;
  let settlementCount = 0;

  for (const {
    partnershipId,
    _sum: { amount },
    _count: count,
  } of donationGroups) {
    if (!amount) {
      continue;
    }
    settlementTotal += amount;
    settlementCount += count;

    const charityIdx = charitiesPartnerships.findIndex(
      ({ partnershipId: id }) => id === partnershipId,
    );
    if (charityIdx === -1) {
      continue;
    }
    const matchedCharityId = charitiesPartnerships[charityIdx].charityId;

    // accumulate if exists, otherwise add new charity schedule
    const scheduleIdx = settlementScheduleInput.findIndex(
      ({ charityId }) => charityId === matchedCharityId,
    );
    if (scheduleIdx === -1) {
      settlementScheduleInput.push({
        charityId: matchedCharityId,
        amount: amount,
        count: count,
      });
    } else {
      settlementScheduleInput[scheduleIdx].amount += amount;
      settlementScheduleInput[scheduleIdx].count += count;
    }
  }
  return {
    settlementTotal,
    settlementCount,
    settlementScheduleInput,
  };
}
async function totalRemittedDonations() {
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
