import { Currency, ReconciliationType, Type } from '@prisma/client';
// import { formatTimestamp, taggify } from '@/libraries/utilities';
import { prisma } from '@/libraries/actions';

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
          reconciliationType: ReconciliationType.AUTO,
          reconciliationFrequency: '0 8,20 * * *',
          paymentScheduleFrequency: '0 10 * * *',
          paymentSimulation: {
            create: {
              paymentFrequency: '0 12 * * *',
            },
          },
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
