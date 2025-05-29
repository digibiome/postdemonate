import { advise } from '@/services/remittance';
import { partner } from './test';

async function main() {
  // pre remittance
  const merchant = await partner();

  // remittance advice process
  await advise({
    merchantId: merchant.id,
    remittanceDue: merchant.remittanceDue,
    serviceTag: merchant.partnerships[0].service.tag,
    serviceTagVersion: merchant.partnerships[0].service.tagVersion,
    merchantTag: merchant.tag,
  });
}

main()
  .catch((error) => console.log('remittance advice error:', error))
  .finally(() => console.log('remittance advised'));
