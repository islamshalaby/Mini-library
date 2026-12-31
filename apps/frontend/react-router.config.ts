import type { Config } from '@react-router/dev/config';

export default {
  // Config options...
  // Server-side render by default, to enable SPA mode set this to `false`
  ssr: true,
  // The build with the failing test pages goes beside the application build.
  buildDirectory:
    process.env.FRONTEND_TEST_ROUTES === '1' ? 'build-test' : 'build',
} satisfies Config;
