import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ensureOpenAcknowledgement } from '@/services/collection/acknowledgement';
import { createDonation } from '@/services/collection/donation';
import {
  ensureOpenRemittance,
  issueMerchantRemittance,
  prepareMerchantRemittanceIssuance,
  verifyMerchantRemittanceIssuance,
} from '@/services/collection/remittance';
import { startDatabaseFixture } from '@/tests/integration/fixture';

describe.sequential('donations around remittance issuance', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
  });

  afterAll(async () => {
    await fixture?.dispose();
  });

  it.each(['mcgyver', 'besco', 'melodies', 'airmalaysia', 'chris'])(
    'bills a %s donation made just after an evening without donations',
    async (key) => {
      const { client } = fixture;
      const { partnershipId, pointId, currency, amounts, partnership } =
        await client.demoJourney.findUniqueOrThrow({
          where: { key },
          include: { partnership: true },
        });
      const { merchantId } = partnership;
      const issue = async () => {
        await client.remittance.updateMany({
          where: { merchantId, status: 'OPEN' },
          data: { closedBy: new Date(Date.now() - 1_000) },
        });
        const timestamp = new Date();
        const plan = await prepareMerchantRemittanceIssuance(client, {
          merchantId,
          timestamp,
          scheduledJobId: `boundary-${key}-${timestamp.getTime()}`,
        });
        await ensureOpenRemittance(client, { merchantId, timestamp });
        const issued = await client.$transaction((tx) => issueMerchantRemittance(tx, plan));
        await verifyMerchantRemittanceIssuance(client, plan, issued?.tag ?? null);
        return issued;
      };

      const { tag: emptyTag } = await ensureOpenAcknowledgement(client, { partnershipId });
      expect(await issue()).toBeUndefined();
      const empty = await client.acknowledgement.findUniqueOrThrow({
        where: { tag: emptyTag },
        include: { remittance: true },
      });
      expect(empty).toMatchObject({
        status: 'CLOSED',
        amount: 0,
        count: 0,
        remittance: { status: 'CLOSED', amount: 0, issuedAt: null },
      });

      const donated = await createDonation(
        {
          partnershipId,
          pointId,
          currency,
          amount: amounts[0],
        },
        client,
      );
      if (!donated.ok) throw new Error(donated.message);
      const { remittance } = await client.acknowledgement.findUniqueOrThrow({
        where: { tag: donated.data.acknowledgementTag },
        include: { remittance: true },
      });
      expect(remittance?.tag).not.toBe(empty.remittanceTag);
      expect(remittance?.status).toBe('OPEN');

      expect(await issue()).toMatchObject({
        tag: remittance?.tag,
        status: 'ISSUED',
        amount: amounts[0],
        count: 1,
      });
    },
  );
});
