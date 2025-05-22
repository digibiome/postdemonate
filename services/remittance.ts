import { prisma } from '@/libraries/globals';
import { getFutureMatches } from '@datasert/cronjs-matcher';
import {
  AcknowledgementStatus,
  BankRecordStatus,
  DonationStatus,
  Ledger,
  RemittanceStatus,
} from '@prisma/client';

export async function advise(merchantId: number) {
  const { remittanceDue } = await getDueFrequency(merchantId);
  const { amount, count } = await totalClosedAcknowledgements(merchantId);
  const { id: remittanceId } = await prisma.remittance.create({
    data: {
      merchantId: merchantId,
      amount: amount || 0,
      count: count || 0,
      dueBy: getFutureMatches(remittanceDue || '30 11 * * *', {
        startAt: new Date().toUTCString(),
        matchCount: 1,
      })[0],
      status: RemittanceStatus.NOTIFIED,
    },
    select: {
      id: true,
    },
  });

  await linkAcknowledgements(merchantId, remittanceId);
  await linkDonations(remittanceId);
}
export async function reconcile() {
  const unreconciledCredits = await getUnreconciledCredits();
  const unreconciledRemittances = await getUnreconciledRemittances();
  const reconciledRecords = unreconciledCredits.flatMap(({ id: creditId, detailOne, detailTwo }) =>
    unreconciledRemittances
      .filter(({ id: remittanceId }) => `${detailOne || ''}${detailTwo || ''}` == `${remittanceId}`)
      .map(({ id: remittanceId }) => ({
        id: creditId,
        remittanceId,
      })),
  );
  await prisma.remittanceRecord.createMany({ data: reconciledRecords });
  // update
  await reconcileCredits(reconciledRecords.flatMap(({ id }) => id));
  await updateStatusReceived(reconciledRecords.flatMap(({ remittanceId }) => remittanceId));
  await updateAcknowledgements();
  await updateDonations();
  // delay
  const delayedRemittances = await prisma.remittance.findMany({
    where: {
      dueBy: {
        lte: new Date(),
      },
      OR: [{ status: RemittanceStatus.NOTIFIED }, { status: RemittanceStatus.DELAYED }],
    },
    select: {
      id: true,
      amount: true,
      dueBy: true,
      acknowledgements: {
        select: {
          donations: {
            select: {
              id: true,
            },
          },
        },
      },
    },
  });
  await prisma.remittanceSupplementary.createMany({
    data: delayedRemittances.flatMap(({ id, amount }) => ({ remittanceId: id, balance: amount })),
  });
  await prisma.remittance.updateMany({
    where: {
      id: {
        in: delayedRemittances.flatMap(({ id }) => id),
      },
    },
    data: {
      status: RemittanceStatus.DELAYED,
    },
  });
  await prisma.donation.updateMany({
    where: {
      id: {
        in: delayedRemittances.flatMap(({ acknowledgements }) => {
          return acknowledgements.flatMap(({ donations }) => {
            return donations.flatMap(({ id }) => id);
          });
        }),
      },
    },
    data: {
      status: DonationStatus.DELAYED,
    },
  });
}
export async function receipt(remittanceId: number) {
  return await prisma.remittance.findUnique({
    where: {
      id: remittanceId,
    },
    select: {
      id: true,
      status: true,
      amount: true,
      updatedAt: true,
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
export async function report(remittanceId: number) {
  return await prisma.remittance.findUnique({
    where: {
      id: remittanceId,
    },
    select: {
      id: true,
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
          tag: true,
        },
      },
      acknowledgements: {
        select: {
          id: true,
          timestamp: true,
          updatedAt: true,
          amount: true,
          donations: {
            select: {
              tag: true,
              amount: true,
              timestamp: true,
            },
          },
          partnership: {
            select: {
              campaign: {
                select: {
                  tag: true,
                  charity: {
                    select: {
                      tag: true,
                    }
                  }
                }
              }
            }
          }
        },
      },
    },
  });
}
export async function supplement(remittanceSupplementaryId: number) {
  return await prisma.remittanceSupplementary.findUnique({
    where: {
      id: remittanceSupplementaryId,
    },
    select: {
      id: true,
      createdAt: true,
      remittance: {
        select: {
          id: true,
          count: true,
          amount: true,
          status: true,
          dueBy: true,
          updatedAt: true,
          acknowledgements: {
            select: {
              id: true,
              timestamp: true,
              updatedAt: true,
              amount: true,
              partnership: {
                select: {
                  merchant: {
                    select: {
                      id: true,
                      name: true,
                      slug: true,
                    },
                  },
                },
              },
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
export async function simulate(merchantId: number) {
  const remittanceGroups = await totalNotified(merchantId);
  await prisma.bankRecord.createMany({
    data: remittanceGroups.flatMap(({ id, _sum: { amount } }) => {
      return {
        bankAccountId: 1,
        ledger: Ledger.CREDIT,
        amount: amount || 0,
        detailOne: `${id}`,
      };
    }),
  });
}
async function linkAcknowledgements(merchantId: number, remittanceId: number) {
  await prisma.acknowledgement.updateMany({
    where: {
      partnership: {
        merchantId: merchantId,
      },
      status: AcknowledgementStatus.CLOSED,
    },
    data: {
      remittanceId: remittanceId,
      status: AcknowledgementStatus.ISSUED,
    },
  });
}
async function linkDonations(remittanceId: number) {
  prisma.donation.updateMany({
    where: {
      acknowledgement: {
        remittanceId: remittanceId,
      },
    },
    data: {
      status: DonationStatus.ISSUED,
    },
  });
}
async function getDueFrequency(merchantId: number) {
  return await prisma.merchant.findUniqueOrThrow({
    where: {
      id: merchantId,
    },
    select: {
      remittanceDue: true,
    },
  });
}
async function getUnreconciledCredits() {
  return await prisma.bankRecord.findMany({
    where: {
      ledger: Ledger.CREDIT,
      status: BankRecordStatus.UNRECONCILED,
    },
    select: {
      id: true,
      detailOne: true,
      detailTwo: true,
    },
  });
}
async function getUnreconciledRemittances() {
  return prisma.remittance.findMany({
    where: {
      OR: [{ status: RemittanceStatus.NOTIFIED }, { status: RemittanceStatus.DELAYED }],
    },
    select: {
      id: true,
    },
  });
}
async function totalClosedAcknowledgements(merchantId: number) {
  const { _sum } = await prisma.acknowledgement.aggregate({
    _sum: {
      amount: true,
      count: true,
    },
    where: {
      partnership: {
        merchantId: merchantId,
      },
      status: AcknowledgementStatus.CLOSED,
    },
  });
  return {
    ..._sum,
  };
}
async function totalNotified(merchantId: number) {
  return await prisma.remittance.groupBy({
    by: ['id'],
    _sum: {
      amount: true,
      count: true,
    },
    where: {
      merchantId: merchantId,
      status: RemittanceStatus.NOTIFIED,
    },
  });
}
async function updateAcknowledgements() {
  await prisma.acknowledgement.updateMany({
    where: {
      remittance: {
        status: RemittanceStatus.RECEIVED,
      },
    },
    data: {
      status: AcknowledgementStatus.REMITTED,
    },
  });
}
async function updateDonations() {
  await prisma.donation.updateMany({
    where: {
      acknowledgement: {
        remittance: {
          status: RemittanceStatus.RECEIVED,
        },
      },
    },
    data: {
      status: DonationStatus.REMITTED,
    },
  });
}
async function updateStatusReceived(remittanceIds: number[]) {
  await prisma.remittance.updateMany({
    where: {
      id: { in: remittanceIds },
    },
    data: {
      status: RemittanceStatus.RECEIVED,
    },
  });
}
async function reconcileCredits(recordIds: number[]) {
  await prisma.bankRecord.updateMany({
    where: {
      id: { in: recordIds },
    },
    data: {
      status: BankRecordStatus.RECONCILED,
    },
  });
}
