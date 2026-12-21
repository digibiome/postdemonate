import type { PrismaClient } from '@/database/resources/client';
import type { OperatorBindings } from '@/system/operator/types';

export async function withOperatorClient<T>(
  env: OperatorBindings,
  operation: (client: PrismaClient) => Promise<T>,
) {
  return await operation(env.client);
}
