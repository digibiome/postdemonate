import { simulate } from '@/services/remittance';
import { partner } from './test';

async function main() {
  // pre remittance
  const merchant = await partner();

  // remittance process
  await simulate(merchant.id);
}

main().catch((error) => console.log('remittance test error:', error));
