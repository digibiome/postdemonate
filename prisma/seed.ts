import { acknowledgementReconciliation } from '@/schedules/cronbee';
import { Currency, ReconciliationType, Type, PrismaClient } from '@prisma/client';
import { cronbee } from 'cronbee';

const prisma = new PrismaClient();

async function main() {
  // SETUP
  const CIC = await prisma.headquarters.create({
    data: {
      org: {
        create: {
          type: Type.Headquarters,
        },
      },
    },
  });
  const MY = await prisma.distributor.create({
    data: {
      headquarters: {
        connect: {
          id: CIC.id,
        },
      },
      org: {
        create: {
          type: Type.Distributor,
        },
      },
    },
  });
  const HATI = await prisma.vendor.create({
    data: {
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: Type.Vendor,
        },
      },
    },
  });
  const KUL = await prisma.service.create({
    data: {
      tag: 'KUL',
      distributorId: MY.id,
      vendorId: HATI.id,
    },
  });
  const TRU = await prisma.trustee.create({
    data: {
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: Type.Trustee,
        },
      },
    },
  });
  const KULTRU = await prisma.trusteeship.create({
    data: {
      service: {
        connect: {
          id: KUL.id,
        },
      },
      trustee: {
        connect: {
          id: TRU.id,
        },
      },
      bankAccount: {
        create: {
          org: {
            connect: {
              id: TRU.id,
            },
          },
          remittanceReconciliationFrequency: '0 8,20 * * *',
          settlementScheduleFrequency: '0 9 * * *',
          settlementSimulation: {
            create: {
              settlementFrequency: '0 10 * * *',
            },
          },
          settlementReconciliationFrequency: '0 11 * * *',
        },
      },
    },
  });

  // MERCHANT 1
  const PAED = await prisma.charity.create({
    data: {
      tag: 'PAED',
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: Type.Charity,
        },
      },
    },
  });
  const MIRACLES = await prisma.campaign.create({
    data: {
      tag: 'MIRACLES',
      charityId: PAED.id,
    },
  });
  const MCG = await prisma.merchant.create({
    data: {
      tag: 'MCG',
      acknowledgementFrequency: '0 * * * *',
      remittanceAdviceFrequency: '0 19 * * *',
      remittanceDue: '30 19 * * *',
      remittanceSimulation: {
        create: {
          remittanceFrequency: '30 19 * * *',
        },
      },
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: Type.Merchant,
        },
      },
    },
  });
  const MUTMCG = await prisma.site.create({
    data: {
      tag: 'MUT',
      merchantId: MCG.id,
    },
  });
  const POSMUTMCG = await prisma.point.create({
    data: {
      tag: 1,
      currency: Currency.MYR,
      siteId: MUTMCG.id,
    },
  });
  const MIRACLESMCG = await prisma.partnership.create({
    data: {
      serviceId: KUL.id,
      campaignId: MIRACLES.id,
      merchantId: MCG.id,
    },
  });
  // await acknowledgementReconciliation(MIRACLESMCG.id, String(MCG.acknowledgementFrequency));

  // MERCHANT 2
  const BRIGHT = await prisma.charity.create({
    data: {
      tag: 'BRIGHT',
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: Type.Charity,
        },
      },
    },
  });
  const RUNRISE = await prisma.campaign.create({
    data: {
      tag: 'RUNRISE',
      charityId: BRIGHT.id,
    },
  });
  const CHRIS = await prisma.merchant.create({
    data: {
      tag: 'CHRIS',
      acknowledgementFrequency: '12 * * * *',
      remittanceAdviceFrequency: '0 19 * * *',
      remittanceDue: '30 19 * * *',
      remittanceSimulation: {
        create: {
          remittanceFrequency: '30 7 * * *', // 12 hours late payment
        },
      },
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: Type.Merchant,
        },
      },
    },
  });
  const WEBCHRIS = await prisma.site.create({
    data: {
      tag: 'WEB',
      merchantId: CHRIS.id,
    },
  });
  const FORMWEBCHRIS = await prisma.point.create({
    data: {
      tag: 1,
      currency: Currency.MYR,
      siteId: WEBCHRIS.id,
    },
  });
  const RUNRISECHRIS = await prisma.partnership.create({
    data: {
      serviceId: KUL.id,
      campaignId: RUNRISE.id,
      merchantId: CHRIS.id,
    },
  });
  // await acknowledgementReconciliation(RUNRISECHRIS.id, String(CHRIS.acknowledgementFrequency));

  // MERCHANT 3
  const WGATE = await prisma.charity.create({
    data: {
      tag: 'WGATE',
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: Type.Charity,
        },
      },
    },
  });
  const WELL = await prisma.campaign.create({
    data: {
      tag: 'WELL',
      charityId: WGATE.id,
    },
  });
  const BESCO = await prisma.merchant.create({
    data: {
      tag: 'BESCO',
      acknowledgementFrequency: '24 * * * *',
      remittanceAdviceFrequency: '0 19 * * *',
      remittanceDue: '30 19 * * *',
      remittanceSimulation: {
        create: {
          remittanceFrequency: '30 19 * * *',
        },
      },
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: Type.Merchant,
        },
      },
    },
  });
  const ALAMBESCO = await prisma.site.create({
    data: {
      tag: 'ALAM',
      merchantId: BESCO.id,
    },
  });
  const POSALAMBESCO = await prisma.point.create({
    data: {
      tag: 1,
      currency: Currency.MYR,
      siteId: ALAMBESCO.id,
    },
  });
  const WELLBESCO = await prisma.partnership.create({
    data: {
      serviceId: KUL.id,
      campaignId: WELL.id,
      merchantId: BESCO.id,
    },
  });
  // await acknowledgementReconciliation(WELLBESCO.id, String(BESCO.acknowledgementFrequency));

  // MERCHANT 4
  const NEIGH = await prisma.charity.create({
    data: {
      tag: 'NEIGH',
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: Type.Charity,
        },
      },
    },
  });
  const MELODIES = await prisma.campaign.create({
    data: {
      tag: 'MELODIES',
      charityId: NEIGH.id,
    },
  });
  const M4M = await prisma.merchant.create({
    data: {
      tag: 'M4M',
      acknowledgementFrequency: '36 * * * *',
      remittanceAdviceFrequency: '0 19 * * *',
      remittanceDue: '30 19 * * *',
      remittanceSimulation: {
        create: {
          remittanceFrequency: '30 19 * * *',
        },
      },
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: Type.Merchant,
        },
      },
    },
  });
  const WEBM4M = await prisma.site.create({
    data: {
      tag: 'WEB',
      merchantId: M4M.id,
    },
  });
  const GATEWEBM4M = await prisma.point.create({
    data: {
      tag: 1,
      currency: Currency.MYR,
      siteId: WEBM4M.id,
    },
  });
  const MELODIESM4M = await prisma.partnership.create({
    data: {
      serviceId: KUL.id,
      campaignId: MELODIES.id,
      merchantId: M4M.id,
    },
  });
  // await acknowledgementReconciliation(MELODIESM4M.id, String(M4M.acknowledgementFrequency));

  // MERCHANT 5
  const USAGI = await prisma.charity.create({
    data: {
      tag: 'USAGI',
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: Type.Charity,
        },
      },
    },
  });
  const LUNA = await prisma.campaign.create({
    data: {
      tag: 'LUNA',
      charityId: USAGI.id,
    },
  });
  const MOONBUCKS = await prisma.merchant.create({
    data: {
      tag: 'MOONBUCKS',
      acknowledgementFrequency: '48 * * * *',
      remittanceAdviceFrequency: '0 19 * * *',
      remittanceDue: '30 19 * * *',
      remittanceSimulation: {
        create: {
          remittanceFrequency: '30 19 * * *',
        },
      },
      distributor: {
        connect: {
          id: MY.id,
        },
      },
      org: {
        create: {
          type: Type.Merchant,
        },
      },
    },
  });
  const BBMOONBUCKS = await prisma.site.create({
    data: {
      tag: 'BB',
      merchantId: MOONBUCKS.id,
    },
  });
  const POSBBMOONBUCKS = await prisma.point.create({
    data: {
      tag: 1,
      currency: Currency.MYR,
      siteId: BBMOONBUCKS.id,
    },
  });
  const LUNAMOONBUCKS = await prisma.partnership.create({
    data: {
      serviceId: KUL.id,
      campaignId: LUNA.id,
      merchantId: MOONBUCKS.id,
    },
  });
  // await acknowledgementReconciliation(LUNAMOONBUCKS.id, String(MOONBUCKS.acknowledgementFrequency));
}

// execute the main function
main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    // close Prisma Client at the end
    await prisma.$disconnect();
  });
