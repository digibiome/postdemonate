import { prisma } from '@/libraries/prisma';
import { addMonth } from '@/libraries/utilities';
import { Currency, OrgType } from '@/database/resources/enums';

const service = { id: 1 };
const distributor = { id: 2 };
export const tag = {
  service: 'KUL',
  charity: 'PINK',
  campaign: 'RAINBOW',
  merchant: 'SWATCH',
  site: 'KLCC',
  point: 1,
  version: 0,
};
export const settlementReconciliationFrequency = '0 3 * * *';

export async function register() {
  const threeMonth = addMonth(3);
  const charity = await prisma.charity.upsert({
    where: {
      slug: tag.charity.toLowerCase(),
    },
    update: {},
    create: {
      name: 'Pink Triangle Foundaiton',
      slug: tag.charity.toLowerCase(),
      summary: "Pink Triangle's summary for listing card",
      about: 'A paragraph or two about Pink Triangle for their profile page',
      url: 'pinktriangle.org',
      tag: tag.charity,
      distributor: {
        connect: {
          id: distributor.id,
        },
      },
      org: {
        create: {
          type: OrgType.Charity,
        },
      },
    },
  });
  const campaign = await prisma.campaign.upsert({
    where: {
      slug: tag.campaign.toLowerCase(),
    },
    update: {},
    create: {
      name: 'Operation Rainbow',
      slug: tag.campaign.toLowerCase(),
      summary: "Operation Rainbow's summary for lisitng card",
      about: 'A paragraph or two about Opertaion Rainbow for the profile page',
      message:
        'The message Operation Rainbow wants to say after the donation has been received by Pink Triangle',
      url: 'pinktriangle.org/rainbow',
      cta: 'Sign the pledge',
      tag: tag.campaign,
      endedAt: threeMonth,
      target: 50000000,
      charityId: charity.id,
    },
  });
  const merchant = await prisma.merchant.upsert({
    where: {
      slug: tag.merchant.toLowerCase(),
    },
    update: {},
    create: {
      name: 'Swatch',
      slug: tag.merchant.toLowerCase(),
      summary: 'A summary about Swatch as a company with good CSR',
      about: 'A paragraph or two about Swatch saying they are good people',
      url: 'swatch.com/esg',
      tag: tag.merchant,
      acknowledgementFrequency: '0 * * * *',
      remittanceAdviceFrequency: '0 11 * * *',
      remittanceDue: '30 11 * * *',
      remittanceSimulation: {
        create: {
          remittanceFrequency: '30 11 * * *',
        },
      },
      distributor: {
        connect: {
          id: distributor.id,
        },
      },
      org: {
        create: {
          type: OrgType.Merchant,
        },
      },
    },
  });
  const site = await prisma.site.upsert({
    where: {
      id: 6,
    },
    update: {},
    create: {
      name: 'Swatch KLCC',
      tag: tag.site,
      merchantId: merchant.id,
    },
  });
  const point = await prisma.point.upsert({
    where: {
      id: 6,
    },
    update: {},
    create: {
      tag: tag.point,
      currency: Currency.MYR,
      siteId: site.id,
    },
  });
  const partnership = await prisma.partnership.upsert({
    where: {
      id: 6,
    },
    update: {},
    create: {
      message:
        'Thank you message from Swatch about how the donor is doing a good job donating through them',
      url: 'swatch.com/rainbow',
      cta: 'Redeem voucher',
      serviceId: service.id,
      campaignId: campaign.id,
      merchantId: merchant.id,
    },
  });
  const partners = { charity, campaign, merchant, site, point, partnership };
  // console.log('partners:');
  // console.dir(partners);
  return partners;
}
// register()
//   .catch((error) => console.log('registration test error:', error))
//   .finally(() => console.log('registration successful'));
