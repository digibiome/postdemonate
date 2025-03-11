import { PrismaClient } from '@prisma/client';
import CronJobManager from 'cron-job-manager';

const globalForPrisma = global as unknown as { prisma: PrismaClient };
export const prisma = globalForPrisma.prisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export const scheduler = new CronJobManager();
