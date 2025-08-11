import { PrismaClient } from '@prisma/client';
import { createAuthClient } from 'better-auth/react';
import { customSessionClient, phoneNumberClient } from 'better-auth/client/plugins';
import type { auth } from './auth';

const globalForPrisma = global as unknown as { prisma: PrismaClient };
export const prisma = globalForPrisma.prisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export const authClient = createAuthClient({
  plugins: [phoneNumberClient(), customSessionClient<typeof auth>()],
});
export type Session = typeof authClient.$Infer.Session;
