'use server';
import { open } from '@/services/acknowledgment-stub';
import { formatTimestamp } from '@/domain/tags';
import { displayAmount } from '@/libraries/money';
import { getReleasedBy, getRemitBy } from '@/services/collection/due-dates';
import { prisma } from '../libraries/prisma';

const serviceTag = 'KUL';
const pointTag = 1;
const currency = 'MYR';
const serviceTagVersion = 0;

export async function batchDonateMcGyver() {
  const merchantTag = 'MCG';
  const siteTag = 'MUT';
  const pointId = 1;
  const partnershipId = 1;
  const campaignTag = 'MIRACLES';
  const charityTag = 'PAED';
  const donationValues = [8, 100, 500];
  const donationCount = getRandomInt(175, 230);
  const donationTimes = Array.from(getRandomInts(donationCount, 60 * 60 * 1000)).sort(
    function (a, b) {
      return a - b;
    },
  ); // hourly
  const ack = await open({
    partnershipId,
    serviceTag,
    merchantTag,
    campaignTag,
    charityTag,
    serviceTagVersion,
  });
  const now = new Date();
  const donations = Array.from({ length: donationCount }, (v, i) => {
    const amount = donationValues[getRandomInt(0, 2)];
    const timestamp = new Date(now.getTime() + donationTimes[i]);
    return {
      partnershipId,
      pointId,
      amount,
      timestamp,
      tag: [
        serviceTag,
        charityTag,
        campaignTag,
        merchantTag,
        siteTag,
        pointTag,
        currency,
        displayAmount(amount),
        formatTimestamp(timestamp),
        'V0',
      ].join('-'),
      acknowledgementTag: ack.tag,
      dueRemit: getRemitBy(timestamp),
      dueRelease: getReleasedBy(timestamp),
    };
  });
  await prisma.donation.createMany({ data: donations });
}
export async function batchDonateHourly() {
  [
    {
      merchantTag: 'BESCO',
      siteTag: 'ALAM',
      pointId: 3,
      partnershipId: 3,
      campaignTag: 'WELL',
      charityTag: 'WGATE',
      donationValue: 100,
      donationCount: getRandomInt(10, 300),
    },
    {
      merchantTag: 'MOONBUCKS',
      siteTag: 'BB',
      pointId: 5,
      partnershipId: 5,
      campaignTag: 'LUNA',
      charityTag: 'USAGI',
      donationValue: 20,
      donationCount: getRandomInt(0, 230),
    },
  ].map(async (merchant) => {
    const donationTimes = Array.from(getRandomInts(merchant.donationCount, 60 * 60 * 1000)).sort(
      function (a, b) {
        return a - b;
      },
    ); // hourly
    const ack = await open({
      partnershipId: merchant.partnershipId,
      serviceTag,
      merchantTag: merchant.merchantTag,
      campaignTag: merchant.campaignTag,
      charityTag: merchant.charityTag,
      serviceTagVersion,
    });
    const now = new Date();
    const donations = Array.from({ length: merchant.donationCount }, (v, i) => {
      const timestamp = new Date(now.getTime() + donationTimes[i]);
      return {
        partnershipId: merchant.partnershipId,
        pointId: merchant.pointId,
        amount: merchant.donationValue,
        timestamp,
        tag: [
          serviceTag,
          merchant.charityTag,
          merchant.campaignTag,
          merchant.merchantTag,
          merchant.siteTag,
          pointTag,
          currency,
          displayAmount(merchant.donationValue),
          formatTimestamp(timestamp),
          'V0',
        ].join('-'),
        acknowledgementTag: ack.tag,
        dueRemit: getRemitBy(timestamp),
        dueRelease: getReleasedBy(timestamp),
      };
    });
    await prisma.donation.createMany({ data: donations });
  });
}
export async function batchDonateHalfDaily() {
  [
    {
      merchantTag: 'CHRIS',
      siteTag: 'WEB',
      pointId: 2,
      partnershipId: 2,
      campaignTag: 'RUNRISE',
      charityTag: 'BRIGHT',
      donationValue: 10000,
      donationCount: getRandomInt(3, 10),
    },
    {
      merchantTag: 'M4M',
      siteTag: 'WEN',
      pointId: 4,
      partnershipId: 4,
      campaignTag: 'MELODIES',
      charityTag: 'NEIGH',
      donationValue: 7500,
      donationCount: getRandomInt(3, 10),
    },
  ].map(async (merchant) => {
    const donationTimes = Array.from(
      getRandomInts(merchant.donationCount, 12 * 60 * 60 * 1000),
    ).sort(function (a, b) {
      return a - b;
    }); // halfdaily
    const ack = await open({
      partnershipId: merchant.partnershipId,
      serviceTag,
      merchantTag: merchant.merchantTag,
      campaignTag: merchant.campaignTag,
      charityTag: merchant.charityTag,
      serviceTagVersion,
    });
    const now = new Date();
    const donations = Array.from({ length: merchant.donationCount }, (v, i) => {
      const timestamp = new Date(now.getTime() + donationTimes[i]);
      return {
        partnershipId: merchant.partnershipId,
        pointId: merchant.pointId,
        amount: merchant.donationValue,
        timestamp,
        tag: [
          serviceTag,
          merchant.charityTag,
          merchant.campaignTag,
          merchant.merchantTag,
          merchant.siteTag,
          pointTag,
          currency,
          displayAmount(merchant.donationValue),
          formatTimestamp(timestamp),
          'V0',
        ].join('-'),
        acknowledgementTag: ack.tag,
        dueRemit: getRemitBy(timestamp),
        dueRelease: getReleasedBy(timestamp),
      };
    });
    await prisma.donation.createMany({ data: donations });
  });
}
function getRandomInt(min: number, max: number) {
  const minCeiled = Math.ceil(min);
  const maxFloored = Math.floor(max) + 1;
  return Math.floor(Math.random() * (maxFloored - minCeiled) + minCeiled);
}
function getRandomInts(quantity: number, max: number) {
  const set: Set<number> = new Set();
  while (set.size < quantity) {
    set.add(Math.floor(Math.random() * max) + 1);
  }
  return set;
}
