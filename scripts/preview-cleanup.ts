import 'dotenv/config';
import { createPrismaClient } from '@/libraries/prisma';
import { withCurrency } from '@/libraries/money';
import { previewUnusedProfileRemoval } from '@/services/account/cleanup';
import { previewOldDonationRemoval } from '@/services/campaigns/cleanup';

// Shows which donations and unused profiles would be removed on a date (default: now). It only reads.
const at = new Date(process.argv[2] ?? Date.now());
if (Number.isNaN(at.getTime())) throw new Error('Use a date such as 2028-03-22');

const client = createPrismaClient(process.env.DATABASE_URL!);
try {
  const { campaigns, jobs } = await previewOldDonationRemoval(client, at);
  console.log(`Removed by ${at.toISOString()}, from the donations there are now:`);
  console.table(
    campaigns.map(({ cutoff, amount, ...campaign }) => ({
      ...campaign,
      amount: withCurrency(amount),
      cutoff: cutoff.toISOString(),
    })),
  );
  console.log(`Scheduler records: ${jobs}`);

  const { cutoff, ...profiles } = await previewUnusedProfileRemoval(client, at);
  console.log(`Profiles not used since ${cutoff.toISOString()}, if nobody returns:`);
  console.table([profiles]);
} finally {
  await client.$disconnect();
}
