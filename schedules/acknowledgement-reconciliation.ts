import { prisma, scheduler } from '@/libraries/globals';
import { AcknowledgementStatus } from '@prisma/client';

export function acknowledgementReconciliation(
  partnershipId: number,
  acknowledgementFrequency: string,
) {
  scheduler.add(`ack-${partnershipId}`, acknowledgementFrequency, async () => {
    const donationGroups = await prisma.donation.groupBy({
      by: ['acknowledgementId'],
      where: {
        partnershipId: partnershipId,
        acknowledgement: {
          status: AcknowledgementStatus.OPEN,
        },
      },
      _sum: {
        amount: true,
      },
    });
    for (const donationGroup of donationGroups) {
      if (!donationGroup.acknowledgementId) {
        await prisma.acknowledgement.updateMany({
          where: {
            partnershipId: partnershipId,
            status: AcknowledgementStatus.OPEN,
          },
          data: {
            status: AcknowledgementStatus.CLOSED,
          },
        });
        continue;
      }
      await prisma.acknowledgement.update({
        where: {
          id: donationGroup.acknowledgementId,
        },
        data: {
          amount: donationGroup._sum.amount,
          status: AcknowledgementStatus.CLOSED,
        },
      });
    }

    await prisma.acknowledgement.create({
      data: {
        partnershipId: partnershipId,
      },
    });
  });
}
