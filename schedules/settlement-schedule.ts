import { prisma, scheduler } from '@/libraries/globals';
import { DonationStatus, SettlementScheduleStatus, SettlementStatus } from '@prisma/client';

export function settlementSchedule(settlementScheduleFrequency: string) {
  scheduler.add(`sch`, settlementScheduleFrequency, async () => {
    const charities = await prisma.charity.findMany({
      select: {
        id: true,
      },
    });
    const donationGroups = await prisma.donation.groupBy({
      by: ['partnershipId'],
      where: {
        partnership: {
          campaign: {
            charityId: {
              in: charities.flatMap(({ id }) => id),
            },
          },
        },
        status: DonationStatus.REMITTED,
      },
      _sum: {
        amount: true,
      },
    });
    const partnerships = await prisma.partnership.findMany({
      relationLoadStrategy: 'join',
      where: {
        campaign: {
          charityId: {
            in: charities.flatMap(({ id }) => id),
          },
        },
      },
      include: {
        campaign: {
          select: {
            charityId: true,
          },
        },
      },
    });

    interface SettlementSchedule {
      charityId: number;
      amount: number;
    }

    let settlementScheduleInput: SettlementSchedule[] = [];
    let settlementTotal = 0;
    for (const donationGroup of donationGroups) {
      if (!donationGroup._sum.amount) {
        continue;
      }
      settlementTotal += donationGroup._sum.amount;
      const partnership = partnerships.find(({ id }) => id === donationGroup.partnershipId);
      if (!partnership) {
        continue;
      }
      const index = settlementScheduleInput.findIndex(
        ({ charityId }) => charityId === partnership.campaign.charityId,
      );
      if (index > -1) {
        settlementScheduleInput[index].amount += donationGroup._sum.amount;
      } else {
        settlementScheduleInput.push({
          charityId: partnership.campaign.charityId,
          amount: donationGroup._sum.amount,
        });
      }
    }

    const { id: settlementId, settlementSchedules } = await prisma.settlement.create({
      relationLoadStrategy: 'join',
      data: {
        trusteeAccountId: 1,
        amount: settlementTotal,
        settlementSchedules: {
          createMany: {
            data: settlementScheduleInput,
          },
        },
      },
      include: {
        settlementSchedules: {
          select: {
            id: true,
            charityId: true,
          },
        },
      },
    });

    for (const settlementSchedule of settlementSchedules) {
      await prisma.donation.updateMany({
        where: {
          partnership: {
            campaign: {
              charityId: settlementSchedule.charityId,
            },
          },
          status: DonationStatus.REMITTED,
        },
        data: {
          settlementScheduleId: settlementSchedule.id,
          status: DonationStatus.SCHEDULED,
        },
      });
    }
    // pretend we send an email, then:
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
  });
}
