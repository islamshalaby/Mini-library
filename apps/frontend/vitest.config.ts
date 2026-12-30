import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const appDir = fileURLToPath(new URL('./app', import.meta.url));

export default defineConfig({
  test: {
    projects: [
      {
        resolve: {
          alias: {
            '~': appDir,
          },
        },
        test: {
          name: 'components',
          environment: 'jsdom',
          include: ['app/**/*.spec.{ts,tsx}'],
          setupFiles: ['./test/setup.ts'],
        },
      },
      {
        test: {
          name: 'server',
          environment: 'node',
          include: ['server/**/*.spec.ts'],
        },
      },
    ],
  },
});
