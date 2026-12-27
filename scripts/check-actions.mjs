// Run after `pnpm build`. Every function in a 'use server' file can be called by anyone, so
// this fails when the build registers one that is not a `handle…` action. Code that only
// reads data uses `import 'server-only'` instead.
import { readFileSync } from 'node:fs';

const manifest = JSON.parse(readFileSync('.next/server/server-reference-manifest.json', 'utf8'));
const callable = [...Object.values(manifest.node), ...Object.values(manifest.edge)];
if (callable.length === 0 || callable.some(({ exportedName }) => !exportedName)) {
  throw new Error(
    'The build did not list its callable functions. Has the manifest format changed?',
  );
}

const unexpected = callable.filter(({ exportedName }) => !/^handle[A-Z]/.test(exportedName));
if (unexpected.length > 0) {
  console.error('These functions can be called from outside, but are not actions:');
  for (const { exportedName, filename } of unexpected)
    console.error(`- ${exportedName} in ${filename}`);
  process.exit(1);
}
console.log(`${callable.length} callable functions, all of them actions.`);
