import 'dotenv/config';
import path from 'node:path';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: path.join('database', 'models'),
  migrations: {
    path: 'database/migrations',
  },
  datasource: {
    // Migrations need a direct (unpooled) connection; Neon's pooler does not support them.
    url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || '',
  },
});
