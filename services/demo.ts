import type { DemoJourneyMetadata } from '@/domain/demo';
import { DemoConfigurationError } from '@/domain/demo';
import { prisma } from '@/libraries/prisma';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { connection } from 'next/server';

const metadataSelect = {
  key: true,
  position: true,
  title: true,
  description: true,
  receipt: true,
  currency: true,
  defaultAmount: true,
} as const;

export async function listDemoJourneys(): Promise<DemoJourneyMetadata[]> {
  await connection();
  return await prisma.demoJourney.findMany({
    orderBy: { position: 'asc' },
    select: metadataSelect,
  });
}

export async function getDemoJourney(key: string): Promise<DemoJourneyMetadata | null> {
  await connection();
  return await prisma.demoJourney.findUnique({
    where: { key },
    select: metadataSelect,
  });
}

export async function resolveDemoDonationTargetWithClient(tx: TransactionClient, key: string) {
  const journey = await tx.demoJourney.findUnique({
    where: { key },
    select: {
      key: true,
      currency: true,
      partnershipId: true,
      pointId: true,
      partnership: { select: { merchantId: true } },
      point: { select: { site: { select: { merchantId: true } } } },
    },
  });
  if (journey === null) {
    throw new DemoConfigurationError(key, `Demo journey ${key} does not exist`);
  }
  if (journey.partnership.merchantId !== journey.point.site.merchantId) {
    throw new DemoConfigurationError(
      key,
      `Demo journey ${key} links a partnership and point from different merchants`,
    );
  }
  return {
    partnershipId: journey.partnershipId,
    pointId: journey.pointId,
    currency: journey.currency,
  };
}

export async function resolveDemoDonationTarget(key: string) {
  return await resolveDemoDonationTargetWithClient(prisma, key);
}
