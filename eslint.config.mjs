import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

/**
 * What each folder may import from, besides itself. docs/architecture.md explains the layers.
 * No file breaks a rule. eslint-suppressions.json is empty, and CI keeps it that way.
 *
 * `database` stands for the Prisma client and its types. Every folder may use the generated
 * enums, and `libraries/prisma` counts as `database`.
 */
const mayImport = {
  app: ['actions', 'components', 'services', 'domain', 'libraries', 'system'],
  actions: ['services', 'domain', 'libraries', 'system'],
  components: ['actions', 'services', 'domain', 'libraries'],
  workflows: ['services', 'domain', 'libraries', 'system', 'database'],
  system: ['workflows', 'services', 'repositories', 'domain', 'libraries', 'database'],
  services: ['repositories', 'domain', 'libraries', 'system helpers', 'database'],
  repositories: ['domain', 'libraries', 'system helpers', 'database'],
  libraries: ['domain', 'system helpers', 'database'],
  domain: ['libraries'],
};

/** The parts of `system/` that do not run jobs, so the folders below it may use them. */
const systemHelpers = [
  './delivery.ts',
  './errors',
  './guards',
  './retry.ts',
  './settings.ts',
  './telemetry',
];

const zones = Object.entries(mayImport).flatMap(([folder, allowed]) => {
  const target = `./${folder}`;
  const message = `${folder}/ may import only from: ${allowed.join(', ')}. Move the code to a folder that may use it, or pass the value in. See docs/architecture.md.`;
  const others = [...Object.keys(mayImport), 'tests', 'scripts'].filter(
    (other) => other !== folder && !allowed.includes(other),
  );
  return [
    ...others.map((other) => ({
      target,
      from: `./${other}`,
      except: other === 'system' && allowed.includes('system helpers') ? systemHelpers : [],
      message,
    })),
    ...(allowed.includes('database')
      ? []
      : [
          { target, from: './database', except: ['./resources/enums.ts'], message },
          { target, from: './libraries/prisma', message },
        ]),
  ];
});

const eslintConfig = defineConfig([
  globalIgnores([
    '.workflow-data/**',
    '.workflow-vitest/**',
    'app/.well-known/**',
    'database/resources/**',
    'playwright-report/**',
  ]),
  ...nextVitals,
  ...nextTypescript,
  {
    files: ['**/*.{js,jsx,mjs,ts,tsx}'],
    // The generated Prisma client is large and imports none of our code, so it can't be in a cycle.
    settings: { 'import/ignore': ['node_modules', 'database/resources'] },
    rules: {
      'react/no-unescaped-entities': 'off',
      'import/no-cycle': 'error',
      'import/no-restricted-paths': ['error', { zones }],
    },
  },
  {
    // The server's log goes through `log`, which keeps private values out of it.
    files: ['{app,actions,domain,libraries,repositories,services,system,workflows}/**/*.{ts,tsx}'],
    ignores: ['system/telemetry/index.ts'],
    rules: { 'no-console': 'error' },
  },
]);

export default eslintConfig;
