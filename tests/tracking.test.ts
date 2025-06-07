import { prisma } from '@/libraries/globals';
import { read, add } from './donation';
import { register } from '../tests/partnership.test';

async function main() {
  // view donation
  let tag: string;
  const initial = await prisma.donation.findFirst({
    select: { tag: true },
  });
  if (initial) {
    tag = initial.tag;
  } else {
    const partners = await register();
    const added = await add({
      partnershipId: partners.partnership.id,
      pointId: partners.point.id,
      amount: 100,
    });
    tag = added;
  }
  console.log('tag:', tag);
  const donation = await read(tag);
  console.log('view donation:');
  console.dir(donation);
}
main().catch((error) => console.log('tracking test error', error));
