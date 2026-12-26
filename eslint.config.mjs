import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default [
  {
    ignores: [
      'apps/backend/dist/**',
      '**/node_modules/**',
      'apps/backend/coverage/**',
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
    ignores: ['apps/backend/src/platform/http/**'],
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
