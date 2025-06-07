import { register, tag } from './partnership.test';
import { reconcile } from '../services/acknowledgment';

async function main() {
  // pre acknowledgement
  const partners = await register();
  // acknowledgement process
  await reconcile(
    {
      partnershipId: partners.partnership.id,
      serviceTag: tag.service,
      serviceTagVersion: tag.version,
      merchantTag: tag.merchant,
      campaignTag: tag.campaign,
      charityTag: tag.charity,
    },
    partners.merchant.id,
  );
}
main().catch((error) => console.log('acknowledgement test arror:', error));
