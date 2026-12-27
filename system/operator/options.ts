import type { PrismaClient } from '@/database/resources/client';
import { getPrisma } from '@/libraries/prisma';
import { JOB_DEFINITIONS, type JobTarget } from '@/system/scheduling/jobs';

/** Every job staff can start, with who it can run for. Values are `<job type>:<entity id>`. */
export async function listJobOptions(client: PrismaClient = getPrisma()) {
  const [partnerships, merchants, accounts] = await Promise.all([
    client.partnership.findMany({
      orderBy: { id: 'asc' },
      select: {
        id: true,
        merchant: { select: { name: true } },
        campaign: { select: { name: true } },
      },
    }),
    client.merchant.findMany({
      where: { partnerships: { some: {} } },
      orderBy: { id: 'asc' },
      select: { id: true, name: true },
    }),
    client.bankAccount.findMany({
      where: { trusteeships: { some: {} } },
      orderBy: { id: 'asc' },
      select: { id: true, tag: true },
    }),
  ]);
  const partnershipTargets = partnerships.map(({ id, merchant, campaign }) => ({
    id,
    name: [merchant.name, campaign.name].filter(Boolean).join(', ') || `Partnership ${id}`,
  }));
  const merchantTargets = merchants.map(({ id, name }) => ({ id, name: name ?? `Merchant ${id}` }));
  const accountTargets = accounts.map(({ id, tag }) => ({ id, name: tag }));
  const targets: Record<JobTarget, { id: number; name: string }[]> = {
    partnershipId: partnershipTargets,
    merchantId: merchantTargets,
    bankAccountId: accountTargets,
  };
  return JOB_DEFINITIONS.map(({ type, title, target }) => ({
    title,
    options: targets[target].map(({ id, name }) => ({ value: `${type}:${id}`, name })),
  }));
}

/** The report a finished job produced, when it has a page of its own. */
export function jobResultHref(resultKey: string | null) {
  const path = { ACK: '/ack', REM: '/rem', REC: '/rec', PAY: '/sch' }[resultKey?.slice(0, 3) ?? ''];
  return path === undefined ? null : `${path}/${encodeURIComponent(resultKey!)}`;
}

/** Latest donations people made, to pick one without knowing its tag. */
export async function listRecentDonations(client: PrismaClient = getPrisma(), take = 8) {
  return await client.donation.findMany({
    where: { source: 'LIVE' },
    orderBy: { id: 'desc' },
    take,
    select: {
      tag: true,
      amount: true,
      currency: true,
      status: true,
      createdAt: true,
      partnership: { select: { merchant: { select: { name: true } } } },
    },
  });
}
