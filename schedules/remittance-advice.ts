import { prisma } from '../libraries/prisma';
import { argument } from '../libraries/utilities';
import { AcknowledgementStatus, DonationStatus, RemittanceStatus } from '@prisma/client';
import { sendAt } from 'cron';

const merchantId = Number(argument('--merchant-id'));
const merchant = await prisma.merchant.findUnique({
  where: {
    id: merchantId,
  },
});
if (merchant) {
  const acknowledgementAggregate = await prisma.acknowledgement.aggregate({
    _sum: {
      amount: true,
    },
    where: {
      partnership: {
        merchantId: merchantId,
      },
      status: AcknowledgementStatus.CLOSED,
    },
  });

  const remittance = await prisma.remittance.create({
    data: {
      merchantId: merchantId,
      amount: acknowledgementAggregate._sum.amount || 0,
      dueBy: String(sendAt(String(merchant?.remittanceDue)).toUTC()),
      status: RemittanceStatus.NOTIFIED,
    },
  });
  await prisma.acknowledgement.updateMany({
    where: {
      partnership: {
        merchantId: merchantId,
      },
      status: AcknowledgementStatus.CLOSED,
    },
    data: {
      remittanceId: remittance.id,
      status: AcknowledgementStatus.DUE,
    },
  });
  await prisma.donation.updateMany({
    where: {
      acknowledgement: {
        remittanceId: remittance.id,
      },
    },
    data: {
      status: DonationStatus.NOTIFIED,
    },
  });
}
