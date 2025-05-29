import { reconcile as ackReconcile } from '../../services/acknowledgment';
import { partner } from './test';

async function main() {
  // pre acknowledgement
  const merchant = await partner();
  // acknowledgement process
  await ackReconcile(
    {
      partnershipId: merchant.partnerships[0].id,
      serviceTag: merchant.partnerships[0].service.tag,
      serviceTagVersion: merchant.partnerships[0].service.tagVersion,
      merchantTag: merchant.tag,
      campaignTag: merchant.partnerships[0].campaign.tag,
      charityTag: merchant.partnerships[0].campaign.charity.tag,
    },
    merchant.id,
  );
}
main().catch((error) => console.log('merchant test arror:', error));
