import { register, tag } from '@/services/partnership.test';
import { advise } from '@/services/remittance';

async function main() {
  // pre remittance
  const partners = await register();

  // remittance advice process
  await advise({
    merchantId: partners.merchant.id,
    remittanceDue: partners.merchant.remittanceDue,
    serviceTag: tag.service,
    serviceTagVersion: tag.version,
    merchantTag: tag.merchant,
  });
}

main()
  .catch((error) => console.log('remittance advice error:', error))
  .finally(() => console.log('remittance advised'));
