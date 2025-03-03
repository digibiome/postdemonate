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
      name: 'Pulse Paediatric Foundation',
      slug: 'pulse',
      summary: 'Charity summary ipsum dolor sit amet',
      about: 'Charity about ipsum dolor sit amet consectetur',
      url: 'pulsepaediatric.org',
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
      name: 'Miracles in Emergency',
      slug: 'miracles',
      summary: 'Campaign summary ipsum dolor sit amet',
      about: 'Campaign summary ipsum dolor sit amet consectetur',
      message: 'Thank you message from Charity',
      url: 'pulsepaediatric.org/miracles',
      cta: 'Learn more',
      tag: 'MIRACLES',
      charityId: PAED.id,
    },
  });
  const MCG = await prisma.merchant.create({
    data: {
      name: 'Mcgyver',
      slug: 'mcgyver',
      summary: 'Merchant summary ipsum dolor sit amet',
      about: 'Merchant summary ipsum dolor sit amet consectetur',
      url: 'mcgyver.com/esg',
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
      name: 'McGyver Mutiara Damansara',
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
      message: 'Partnership thank you message',
      url: 'mcgyver.com/esg/miracles',
      cta: 'Learn more',
      serviceId: KUL.id,
      campaignId: MIRACLES.id,
      merchantId: MCG.id,
    },
  });
  // await acknowledgementReconciliation(MIRACLESMCG.id, String(MCG.acknowledgementFrequency));

  // MERCHANT 2
  const BRIGHT = await prisma.charity.create({
    data: {
      name: 'Brightside Foundation',
      slug: 'brightside',
      summary: 'Charity summary ipsum dolor sit amet',
      about: 'Charity about ipsum dolor sit amet consectetur',
      url: 'brightside.org',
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
      name: 'Run & Rise',
      slug: 'runrise',
      summary: 'Campaign summary ipsum dolor sit amet',
      about: 'Campaign about ipsum dolor sit amet consectetur',
      message: 'Thank you message from Charity',
      url: 'facebook.com/runrise',
      cta: 'Learn more',
      tag: 'RUNRISE',
      charityId: BRIGHT.id,
    },
  });
  const CHRIS = await prisma.merchant.create({
    data: {
      name: 'Christopher Houdini',
      slug: 'chris',
      summary: 'Merchant summary ipsum dolor sit amet',
      about: 'Merchant about ipsum dolor sit amet consectetur',
      url: 'facebook.com/christopher-houdini',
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
      name: 'Christoper Houdini',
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
      message: 'Partnership thank you message',
      url: 'facebook.com/christopher-houdini?postid=123456',
      cta: 'Learn more',
      serviceId: KUL.id,
      campaignId: RUNRISE.id,
      merchantId: CHRIS.id,
    },
  });
  // await acknowledgementReconciliation(RUNRISECHRIS.id, String(CHRIS.acknowledgementFrequency));

  // MERCHANT 3
  const WGATE = await prisma.charity.create({
    data: {
      name: 'Watergate Foundation',
      slug: 'watergate',
      summary: 'Charity summary ipsum dolor sit amet',
      about: 'Charity summary ipsum dolor sit amet consectetur',
      url: 'watergate.org',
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
      name: 'Hopewell',
      slug: 'hopewell',
      summary: 'Campaign summary ipsum dolor sit amet',
      about: 'Campaign about ipsum dolor sit amet consectetur',
      message: 'Thank you message from Charity',
      url: 'besco.com/hopewell',
      cta: 'Learn more',
      tag: 'WELL',
      charityId: WGATE.id,
    },
  });
  const BESCO = await prisma.merchant.create({
    data: {
      name: 'Besco',
      slug: 'besco',
      summary: 'Merchant summary ipsum dolor sit amet',
      about: 'Merchant about ipsum dolor sit amet consectetur',
      url: 'besco.com/csr',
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
      name: 'Besco Sri Alam',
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
      message: 'Partnership thank you message',
      url: 'besco.com/hopewell/promo',
      cta: 'Learn more',
      serviceId: KUL.id,
      campaignId: WELL.id,
      merchantId: BESCO.id,
    },
  });
  // await acknowledgementReconciliation(WELLBESCO.id, String(BESCO.acknowledgementFrequency));

  // MERCHANT 4
  const NEIGH = await prisma.charity.create({
    data: {
      name: 'Neighbourly Network',
      slug: 'neighbourly',
      summary: 'Charity summary ipsum dolor sit amet',
      about: 'Charity about ipsum dolor sit amet consectetur',
      url: 'neighbourlynetwork.net',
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
      name: 'Melodies for Meals: Charity Gala',
      slug: 'melodies',
      summary: 'Campaign summary ipsum dolor sit amet',
      about: 'Campaign about ipsum dolor sit amet consectetur',
      message: 'Thank you message from Charity',
      url: 'melodiesformeals.com',
      cta: 'Learn more',
      tag: 'MELODIES',
      charityId: NEIGH.id,
    },
  });
  const M4M = await prisma.merchant.create({
    data: {
      name: 'Melodies for Meals',
      slug: 'm4m',
      summary: 'Merchant summary ipsum dolor sit amet',
      about: 'Merchant about ipsum dolor sit amet consectetur',
      url: 'melodiesformeals.com/about',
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
      name: 'Melodies for Meals',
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
      message: 'Partnership thank you message',
      url: 'melodiesformeals.com/updates',
      cta: 'Learn more',
      serviceId: KUL.id,
      campaignId: MELODIES.id,
      merchantId: M4M.id,
    },
  });
  // await acknowledgementReconciliation(MELODIESM4M.id, String(M4M.acknowledgementFrequency));

  // MERCHANT 5
  const USAGI = await prisma.charity.create({
    data: {
      name: 'Usagi Shelter',
      slug: 'usagi',
      summary: 'Charity summary ipsum dolor sit amet',
      about: 'Charity about ipsum dolor sit amet consectetur',
      url: 'usagishelter.org',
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
      name: 'Finding Luna',
      slug: 'luna',
      summary: 'Campaign summary ipsum dolor sit amet',
      about: 'Campaign about ipsum dolor sit amet consectetur',
      message: 'Thank you message from Charity',
      url: 'usagishelter.org/finding-luna',
      cta: 'Learn more',
      tag: 'LUNA',
      charityId: USAGI.id,
    },
  });
  const MOONBUCKS = await prisma.merchant.create({
    data: {
      name: 'Moonbucks',
      slug: 'moonbucks',
      summary: 'Merchant summary ipsum dolor sit amet',
      about: 'Merchant about ipsum dolor sit amet consectetur',
      url: 'moonbucks.com/about/social-responsibility',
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
      name: 'Moonbucks Bukit Bintang',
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
      message: 'Partnership thank you message',
      url: 'moonbucks.com/news/usagi-shelter-campaign-launch',
      cta: 'Learn more',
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
