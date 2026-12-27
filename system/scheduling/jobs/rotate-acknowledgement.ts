import { z } from 'zod';
import {
  AcknowledgementStatus,
  RemittanceStatus,
  ScheduledJobType,
} from '@/database/resources/enums';
import { ensureOpenAcknowledgement } from '@/services/collection/acknowledgement';
import { fillAcknowledgement } from '@/services/collection/generation';
import { defineJob } from '@/system/scheduling/definition';

/** Closes a partnership's acknowledgement report and opens the next. */
export const rotateAcknowledgement = defineJob({
  type: 'rotate-acknowledgement',
  recordType: ScheduledJobType.ACKNOWLEDGEMENT_ROTATION,
  code: 'ack',
  title: 'Close the acknowledgement',
  target: 'partnershipId',
  schedule: {
    owner: 'merchant',
    frequency: (merchant) => merchant.acknowledgementFrequency,
    tasks: ({ tag, partnerships }) =>
      partnerships.map(({ id, campaign }) => ({ id, key: `ack-${tag}-${campaign.tag ?? id}` })),
  },
  dispatchOrder: 'first',
  plan: z.object({
    version: z.literal(1),
    type: z.literal('rotate-acknowledgement'),
    priorAcknowledgementTags: z.array(z.string()),
    priorRemittanceTags: z.array(z.string()),
  }),
  async prepare(client, { partnershipId }) {
    const [acknowledgements, remittances] = await Promise.all([
      client.acknowledgement.findMany({
        where: { partnershipId, status: AcknowledgementStatus.OPEN },
        orderBy: [{ createdAt: 'desc' }, { tag: 'asc' }],
        select: { tag: true },
      }),
      client.remittance.findMany({
        where: {
          merchant: { partnerships: { some: { id: partnershipId } } },
          status: RemittanceStatus.OPEN,
        },
        orderBy: [{ createdAt: 'desc' }, { tag: 'asc' }],
        select: { tag: true },
      }),
    ]);
    return {
      priorAcknowledgementTags: acknowledgements.map(({ tag }) => tag),
      priorRemittanceTags: remittances.map(({ tag }) => tag),
    };
  },
  async run({ client, input, plan }) {
    const now = new Date(input.scheduledAt);
    // Fill the closing periods first, so that closing them counts the generated donations.
    for (const tag of plan.priorAcknowledgementTags) {
      await fillAcknowledgement({ client, tag, trigger: 'rotation', now });
    }
    const { tag } = await ensureOpenAcknowledgement(client, {
      partnershipId: input.partnershipId,
      scheduled: true,
      timestamp: now,
      scheduledJobId: input.jobId,
    });
    return tag;
  },
  async verify({ client, input, plan }, resultKey) {
    const { jobId, partnershipId } = input;
    const result = await client.acknowledgement.findUnique({
      where: { tag: resultKey },
      include: { remittance: true },
    });
    if (
      result === null ||
      result.partnershipId !== partnershipId ||
      result.status !== AcknowledgementStatus.OPEN ||
      result.remittance === null ||
      result.remittance.status !== RemittanceStatus.OPEN
    ) {
      throw new Error(`Acknowledgement rotation ${jobId} is incomplete`);
    }
    if (!plan.priorAcknowledgementTags.includes(result.tag) && result.scheduledJobId !== jobId) {
      throw new Error(`Acknowledgement ${result.tag} is missing its scheduled job marker`);
    }
    const { remittance } = result;
    if (!plan.priorRemittanceTags.includes(remittance.tag) && remittance.scheduledJobId !== jobId) {
      throw new Error(`Remittance ${remittance.tag} is missing its scheduled job marker`);
    }
    const openPriorAcknowledgements = await client.acknowledgement.count({
      where: {
        tag: { in: plan.priorAcknowledgementTags.filter((tag) => tag !== result.tag) },
        status: AcknowledgementStatus.OPEN,
      },
    });
    if (openPriorAcknowledgements !== 0) {
      throw new Error(
        `open prior acknowledgements: expected 0, found ${openPriorAcknowledgements}`,
      );
    }
    return {
      expected: { openPriorAcknowledgements: 0 },
      actual: { openPriorAcknowledgements },
    };
  },
});
