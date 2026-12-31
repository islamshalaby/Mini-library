import {
  type RouteConfig,
  index,
  layout,
  route,
} from '@react-router/dev/routes';

// Pages for the checks only, such as ones that fail on purpose. Only
// `test/build-test-routes.ts` sets this; the application build never holds them.
const testRoutes =
  process.env.FRONTEND_TEST_ROUTES === '1'
    ? [
        route('__test__/failure/:kind', '../test/routes/failure.tsx'),
        route('__test__/policy', '../test/routes/policy.tsx'),
      ]
    : [];

export default [
  index('routes/root-redirect.tsx'),
  // The frame is outside the language route, so that everything a page route
  // throws is explained by that route, inside the frame.
  layout('routes/language-layout.tsx', [
    route(':lang', 'routes/page-boundary.tsx', [
      index('routes/home.tsx'),
      ...testRoutes,
      route('*', 'routes/not-found.tsx'),
    ]),
    // An address `:lang` cannot match, such as one starting with two slashes.
    // Without this React Router answers it itself, outside the frame.
    route('*', 'routes/page-boundary.tsx', { id: 'unmatched' }),
  ]),
] satisfies RouteConfig;
