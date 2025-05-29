import { register } from '@/services/partnership.test';
import { simulate } from './remittance';

async function main() {
  // pre remittance
  const partners = await register();

  // remittance process
  await simulate(partners.merchant.id);
}

main().catch((error) => console.log('remittance test error:', error));
