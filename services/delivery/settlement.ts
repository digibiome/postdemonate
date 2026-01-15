import { DonationStatus } from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { DomainError } from '@/domain/errors';
import { CharityErrorCode } from '@/domain/errors/charity';
import { verifyCharityForSettlementAdvice } from '@/domain/verification/charity';
import { getFutureDate, ID } from '@/libraries/utilities';
import { aggregateRemittedDonationsByCharity } from '@/repositories/donation';
import type { ServiceTagging } from '@/repositories/types';
import { reconcileCharitySettlementCount } from '@/services/delivery/reconcilation';
import { SystemError } from '@/system/errors';
import { recordDomainFailure } from '@/system/telemetry';

export async function issueCharitySettlements(
  tx: TransactionClient,
  { serviceTag = 'KUL', tagVersion = 0 }: ServiceTagging = {},
) {
  const charities = await tx.charity.findMany({
    select: {
      id: true,
      tag: true,
      settlementDue: true,
      settlementAdviceCount: true,
    },
  });
  if (charities.length === 0)
    throw new SystemError('No charities found for settlement advice issuance');
  const now = new Date();
  for (const charity of charities) {
    if (charity.tag === null) {
      recordDomainFailure(new DomainError(CharityErrorCode.CHARITY_TAG_MISSING), {
        charityId: charity.id,
        operation: 'SettlementAdvice',
      });
      continue;
    }
    charity.settlementAdviceCount = await reconcileCharitySettlementCount(
      tx,
      charity.id,
      charity.settlementAdviceCount,
    );
    const { count, amount } = await aggregateRemittedDonationsByCharity(tx, charity.id);
    if (count === 0) return;
    const settlement = await tx.settlement.create({
      data: {
        tag: `PAY-${serviceTag}-${charity.tag}-${ID(charity.settlementAdviceCount + 1, 7)}-V${tagVersion}`,
        trusteeAccountId: 1,
        charityId: charity.id,
        amount,
        balance: amount,
        count,
        createdAt: now,
        dueBy: getFutureDate(charity.settlementDue, now),
      },
      select: { tag: true },
    });
    await tx.donation.updateMany({
      where: {
        partnership: { campaign: { charityId: charity.id } },
        status: DonationStatus.REMITTED,
      },
      data: {
        settlementTag: settlement.tag,
        status: DonationStatus.SCHEDULED,
      },
    });
    const remittances = await tx.remittance.findMany({
      where: {
        acknowledgements: {
          some: { donations: { some: { settlementTag: settlement.tag } } },
        },
      },
      select: { tag: true },
    });
    await tx.remittanceSettlement.createMany({
      data: remittances.map((remittance) => ({
        remittanceTag: remittance.tag,
        settlementTag: settlement.tag,
      })),
    });
  }
}
