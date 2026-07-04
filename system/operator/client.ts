import { createPrismaClient } from '@/libraries/prisma';
import type { OperatorBindings } from '@/system/operator/types';

export async function withOperatorClient<T>(
  env: OperatorBindings,
  operation: (client: ReturnType<typeof createPrismaClient>) => Promise<T>,
) {
  const client = createPrismaClient(env.DB, { acknowledgeNonAtomicWrites: true });
  try {
    return await operation(client);
  } finally {
    await client.$disconnect();
  }
}
