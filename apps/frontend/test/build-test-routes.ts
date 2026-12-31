/**
 * Builds the application a second time, into `build-test/`, with the pages that
 * only checks use: ones that fail on purpose and one with the dialog. `build/`
 * never holds them.
 */
import { spawnSync } from 'node:child_process';

const result = spawnSync('pnpm', ['exec', 'react-router', 'build'], {
  stdio: 'inherit',
  env: { ...process.env, FRONTEND_TEST_ROUTES: '1' },
});

process.exit(result.status ?? 1);
