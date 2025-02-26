import { cronbee } from 'cronbee';

export async function acknowledgementReconciliation(
  partnershipId: number,
  acknowledgementFrequency: string,
) {
  cronbee.ensure({
    taskName: `ack-${partnershipId}`,
    taskRun: `pnpm dlx tsx src/schedules/acknowledgement.ts --partnership-id ${partnershipId}`,
    cron: String(acknowledgementFrequency),
  });
}
