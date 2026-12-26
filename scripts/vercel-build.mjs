// Vercel runs `vercel-build` instead of `build`. Production deployments apply
// pending Prisma migrations to Neon before building. Previews do the same to
// their own database, but only when MIGRATE_PREVIEW is "true", which says that
// Preview's DATABASE_URL_UNPOOLED does not point at production.
import { execFileSync } from 'node:child_process';

function run(command, args) {
  execFileSync(command, args, { stdio: 'inherit' });
}

const environment = process.env.VERCEL_ENV;

if (
  environment === 'production' ||
  (environment === 'preview' && process.env.MIGRATE_PREVIEW === 'true')
) {
  run('pnpm', ['exec', 'prisma', 'migrate', 'deploy']);
} else {
  console.log(`Skipping migrations for VERCEL_ENV=${environment ?? 'unset'}`);
}
run('pnpm', ['exec', 'next', 'build']);
