import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default [
  {
    ignores: [
      'apps/backend/dist/**',
      '**/node_modules/**',
      'apps/backend/coverage/**',
      'apps/frontend/build/**',
      'apps/frontend/build-test/**',
      'apps/frontend/storybook-static/**',
      'apps/frontend/.react-router/**',
      '**/*.tsbuildinfo',
      // TD-065: generated `prisma contract emit` output is the only exempt source.
      'apps/backend/src/platform/database/generated/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      'max-lines': [
        'error',
        { max: 500, skipBlankLines: false, skipComments: false },
      ],
    },
  },
  {
    files: ['apps/frontend/**/*.{ts,tsx}'],
    ...reactHooks.configs.flat.recommended,
  },
  {
    ignores: ['apps/backend/src/platform/http/**', 'apps/frontend/server/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: ['express'],
          patterns: ['express/*'],
        },
      ],
    },
  },
];
