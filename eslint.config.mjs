import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

const eslintConfig = defineConfig([
  globalIgnores(['.workflow-data/**', '.workflow-vitest/**', 'database/resources/**']),
  ...nextVitals,
  ...nextTypescript,
  {
    rules: {
      'react/no-unescaped-entities': 'off',
    },
  },
]);

export default eslintConfig;
