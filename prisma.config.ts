import 'dotenv/config';
import path from 'node:path';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: path.join('database', 'models'),
  // schema: path.join('prisma'),
  migrations: {
    path: 'database/migrations',
    seed: 'pnpm tsx database/seed.ts',
  },
  datasource: {
    url: process.env.DATABASE_URL || 'mysql://user:password@localhost:3306/database',
  },
});
