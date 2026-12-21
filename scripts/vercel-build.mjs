// Vercel runs `vercel-build` instead of `build`. Production deployments apply
// pending Prisma migrations to Neon before building; previews never migrate,
// because they share the production database unless given their own branch.
import { execFileSync } from 'node:child_process';

function run(command, args) {
  execFileSync(command, args, { stdio: 'inherit' });
}

if (process.env.VERCEL_ENV === 'production') {
  run('pnpm', ['exec', 'prisma', 'migrate', 'deploy']);
} else {
  console.log(`Skipping migrations for VERCEL_ENV=${process.env.VERCEL_ENV ?? 'unset'}`);
}
run('pnpm', ['exec', 'next', 'build']);
