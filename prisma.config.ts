import 'dotenv/config';
import path from 'node:path';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: path.join('database', 'models'),
  migrations: {
    path: 'database/migrations',
  },
  datasource: {
    // Prisma's CLI requires a SQLite URL even though the application uses a D1 binding at runtime.
    url: process.env.LOCAL_DATABASE_URL || `file:${path.resolve('database', 'dev.sqlite')}`,
  },
});
