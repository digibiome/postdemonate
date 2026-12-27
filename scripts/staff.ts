import 'dotenv/config';
import { z } from 'zod';
import { prisma } from '@/libraries/prisma';
import { addStaff, listStaff, removeStaff } from '@/services/account/staff';
import { requireSetting } from '@/system/settings';

// Gives and takes staff access, in the database that DATABASE_URL points at.
const USAGE = 'Use: pnpm staff list | pnpm staff add <email> | pnpm staff remove <email>';

const [command, address] = process.argv.slice(2);
const email = z.email().safeParse(address?.trim().toLowerCase()).data;
if (command !== 'list' && !(email && (command === 'add' || command === 'remove'))) {
  console.error(USAGE);
  process.exit(1);
}

console.log(`Database: ${new URL(requireSetting('DATABASE_URL')).host}`);
try {
  if (command === 'add') {
    const result = await addStaff(email!);
    if (result === 'unchanged') console.log(`${email} already has staff access.`);
    else {
      if (result === 'promoted')
        console.log(`${email} already had an account. Its old password and sign-ins are gone.`);
      console.log(`${email} has staff access. To choose a password, use "Forgot your password?".`);
    }
  } else if (command === 'remove') {
    const removed = await removeStaff(email!);
    console.log(removed ? `${email} no longer has staff access.` : `${email} is not staff.`);
  }
  console.table(await listStaff());
} finally {
  await prisma.$disconnect();
}
