import { register } from '@/tests/partnership.test';
import { simulate } from '../services/remittance';

async function main() {
  // pre remittance
  const partners = await register();

  // remittance process
  await simulate(partners.merchant.id);
}

main().catch((error) => console.log('remittance test error:', error));
