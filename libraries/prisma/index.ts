import { PrismaClient } from '@/database/resources/client';
import { PrismaPg } from '@prisma/adapter-pg';

// const adapter = new PrismaPg({
//   host: 'localhost',
//   port: 3306,
//   connectionLimit: 5,
// });
const connectionString = `${process.env.DATABASE_URL}`;
const adapter = new PrismaPg({ connectionString });
const globalForPrisma = global as unknown as { prisma: PrismaClient };
export const prisma = globalForPrisma.prisma || new PrismaClient({ adapter });
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
