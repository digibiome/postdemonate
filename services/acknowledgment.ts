'use server';
import { prisma } from '@/libraries/prisma';
import { AcknowledgementStatus, DonationStatus } from '@/database/resources/client';
import { formatTimestamp, getDate, getFutureDate } from '@/libraries/utilities';

type AckDTO = {
  partnershipId: number;
  serviceTag: string | null;
  merchantTag: string | null;
  campaignTag: string | null;
  charityTag: string | null;
  serviceTagVersion: number;
};

// for ack generation
async function create(ackDTO: AckDTO) {
  const now = new Date();
  const merchant = await prisma.merchant.findFirstOrThrow({
    where: {
      partnerships: {
        some: {
          id: ackDTO.partnershipId,
        },
      },
    },
    select: {
      acknowledgementFrequency: true,
    },
  });
  const ack = await prisma.acknowledgement.create({
    data: {
      tag: [
        'ACK',
        ackDTO.serviceTag,
        ackDTO.merchantTag,
        ackDTO.campaignTag,
        ackDTO.charityTag,
        formatTimestamp(now),
        ackDTO.serviceTagVersion,
      ].join('-'),
      partnershipId: ackDTO.partnershipId,
      createdAt: now,
      dueClose: getFutureDate(merchant.acknowledgementFrequency ?? '0 * * * *', now),
    },
    select: { tag: true },
  });
  console.log('acknowledgement created:');
  console.dir(ack);
  return {
    tag: ack.tag,
    acknowledgementFrequency: merchant.acknowledgementFrequency,
  };
}
export async function open(ackDTO: AckDTO) {
  // find open ack if any
  const currentAck = await prisma.acknowledgement.findFirst({
    where: {
      partnershipId: ackDTO.partnershipId,
      status: AcknowledgementStatus.OPEN,
    },
    select: {
      tag: true,
      createdAt: true,
      partnership: {
        select: {
          merchant: {
            select: {
              acknowledgementFrequency: true,
            },
          },
        },
      },
    },
  });

  // if there's no open ack, return a new ack
  if (!currentAck) {
    return await create(ackDTO);
  }
  // check ack due time
  const ackClosingTime = getFutureDate(
    currentAck.partnership.merchant.acknowledgementFrequency,
    currentAck.createdAt,
  );
  if (new Date(ackClosingTime).getTime() > new Date().getTime()) {
    console.log('no new ack opened');
    return {
      tag: currentAck.tag,
      acknowledgementFrequency: currentAck.partnership.merchant.acknowledgementFrequency,
    };
  }
  // ack is due a new one
  // total up donations for the due ack
  const { _sum, _count } = await prisma.donation.aggregate({
    where: {
      acknowledgementTag: currentAck.tag,
    },
    _sum: {
      amount: true,
    },
    _count: {
      tag: true,
    },
  });
  console.log(
    'total donation for %i: RM %i, %i donations',
    currentAck.tag,
    _sum.amount,
    _count.tag,
  );

  // close the due ack
  const closedAck = await prisma.acknowledgement.update({
    where: {
      tag: currentAck.tag,
    },
    data: {
      closedAt: new Date(),
      status: AcknowledgementStatus.CLOSED,
      amount: _sum.amount || 0,
      count: _count.tag || 0,
    },
  });
  console.log('closed ack:');
  console.dir(closedAck);
  // return a new ack
  return await create(ackDTO);
}
export async function close(merchantId: number) {
  // candidate acks to close, so total up donations for each ack
  const closingAcks = await prisma.donation.groupBy({
    by: ['acknowledgementTag'],
    where: {
      partnership: {
        merchantId: merchantId,
      },
      acknowledgement: {
        status: AcknowledgementStatus.OPEN,
      },
    },
    _sum: {
      amount: true,
    },
    _count: true,
  });
  console.log('closing acks:');
  console.dir(closingAcks);

  // update the acks with the total amount and count
  for await (const closingAck of closingAcks) {
    const closedAck = await prisma.acknowledgement.update({
      where: {
        tag: closingAck.acknowledgementTag,
        status: AcknowledgementStatus.OPEN,
      },
      data: {
        amount: closingAck._sum.amount || 0,
        count: closingAck._count || 0,
        closedAt: new Date(),
        status: AcknowledgementStatus.CLOSED,
      },
    });
    console.log('closed ack');
    console.dir(closedAck);
  }
  // return the closed acks
  // should be the same array as closing acks but updated status
  return await prisma.acknowledgement.findMany({
    where: {
      tag: {
        in: closingAcks.flatMap(({ acknowledgementTag }) => acknowledgementTag),
      },
      status: AcknowledgementStatus.CLOSED,
    },
  });
}

// for ack reconciliation
export async function reconcile(ackDTO: AckDTO, merchantId: number) {
  await close(merchantId);
  await open(ackDTO);
}

// for remittance advice
export async function compile(merchantId: number) {
  // total for all closed acks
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
  console.log('ack total %i | %i donations', _sum.amount, _sum.count);
  return _sum;
}

// for remittance reconciliation
export async function issued(merchantId: number, remittanceTag: string) {
  // link the candidate acks
  const issuedAcks = await prisma.acknowledgement.updateMany({
    where: {
      partnership: {
        merchantId: merchantId,
      },
      status: AcknowledgementStatus.CLOSED,
    },
    data: {
      remittanceTag: remittanceTag,
      status: AcknowledgementStatus.ISSUED,
    },
  });
  console.log('issued acks:', issuedAcks.count);

  // prisma cannot update relations in updateMany
  // link the donations to the remittance
  const issuedDonations = await prisma.donation.updateMany({
    where: {
      acknowledgement: {
        remittanceTag: remittanceTag,
      },
    },
    data: {
      status: DonationStatus.ISSUED,
    },
  });
  console.log('issued donations:', issuedDonations.count);

  // mysql cannot update and return
  // return the updated acks
  return await prisma.acknowledgement.findMany({
    where: {
      partnership: {
        merchantId,
      },
      remittanceTag,
    },
  });
}

// for reporting
export type AckReport = Awaited<ReturnType<typeof report>>;
export async function report({
  acknowledgementTag,
  donationTag,
  page,
  take = 30,
}: {
  acknowledgementTag: string;
  donationTag?: string;
  page?: number;
  take?: number;
}) {
  let donationPageNumber = 1;
  if (donationTag) {
    const donation = await prisma.donation.findUnique({
      where: {
        tag: donationTag,
        acknowledgementTag,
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
          acknowledgementTag,
        },
      });
      donationPageNumber = Math.ceil(previousDonationsCount / take);
    }
  }
  const queriedAcknowledgement = await prisma.acknowledgement.findUnique({
    where: {
      tag: acknowledgementTag,
    },
    select: {
      id: true,
      tag: true,
      amount: true,
      count: true,
      dueClose: true,
      createdAt: true,
      updatedAt: true,
      closedAt: true,
      status: true,
      _count: {
        select: {
          donations: true,
        },
      },
      partnership: {
        select: {
          merchant: {
            select: {
              id: true,
              name: true,
              slug: true,
              acknowledgementFrequency: true,
            },
          },
          campaign: {
            select: {
              name: true,
              charity: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                },
              },
            },
          },
        },
      },
      donations: {
        select: {
          timestamp: true,
          tag: true,
          amount: true,
        },
        take,
        skip: take * ((page || donationPageNumber) - 1),
        orderBy: {
          timestamp: 'desc',
        },
      },
      remittanceTag: true,
    },
  });
  if (queriedAcknowledgement === null) return null;
  const { _count, ...acknowledgement } = queriedAcknowledgement;
  if (acknowledgement.amount === null) {
    const { _sum } = await prisma.donation.aggregate({
      where: {
        acknowledgementTag,
      },
      _sum: {
        amount: true,
      },
    });
    acknowledgement.amount = _sum.amount;
  }
  return {
    ...acknowledgement,
    count: acknowledgement.count || _count.donations,
    closedAt:
      acknowledgement.closedAt ||
      getFutureDate(
        acknowledgement.partnership.merchant.acknowledgementFrequency,
        acknowledgement.createdAt,
      ),
    donationPageNumber,
  };
}
