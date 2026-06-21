import { prisma } from '@/libraries/prisma';
import { reconcile } from '@/services/banking/reconciliation';
import { issueCharitySettlements } from '@/services/delivery/settlement';
import { SystemError } from '@/system/errors';
import { simulateTrusteeOutboundSettlement } from '@/system/simulation/trustee';
import CronJobManager from 'cron-job-manager';

async function getSchedulableTrusteeAccount() {
  const bankAccount = await prisma.bankAccount.findFirst({
    where: { id: 1 },
    select: {
      tag: true,
      reconciliationFrequency: true,
      settlementAdviceFrequency: true,
      settlementSimulation: { select: { settlementFrequency: true } },
    },
  });
  if (bankAccount === null) throw new SystemError('No trustee bank account found');
  if (bankAccount.settlementSimulation === null)
    throw new SystemError('Trustee bank accoun cannot be simulated');
  return bankAccount;
}
export async function scheduleTrusteeAccount(scheduler: CronJobManager) {
  const bankAccount = await getSchedulableTrusteeAccount();
  scheduler.add(
    `rec-${bankAccount.tag}`,
    bankAccount.reconciliationFrequency,
    async () => await reconcile(),
  );
  // TODO: Restore settlement issuance after its transaction boundary is defined by the refactor.
  // scheduler.add(
  //   `adv-${bankAccount.tag}`,
  //   bankAccount.settlementAdviceFrequency,
  //   async () => await issueCharitySettlements(tx),
  // );
  scheduler.add(
    `outbound-${bankAccount.tag}`,
    bankAccount.settlementSimulation!.settlementFrequency,
    async () => await simulateTrusteeOutboundSettlement(),
  );
}
