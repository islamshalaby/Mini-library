/**
 * Serves `build-test/` with the application's own Express setup, for the checks
 * of the error pages. Set `PORT`, and `NODE_ENV=production`.
 */
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  createFrontendExpressApp,
  type FrontendExpressOptions,
} from '../server/main.ts';

if (process.env.NODE_ENV !== 'production') {
  throw new Error('The error pages are checked in production mode only.');
}

const build = resolve(import.meta.dirname, '../build-test');
const built = (await import(
  pathToFileURL(resolve(build, 'server/index.js')).href
)) as { app: NonNullable<FrontendExpressOptions['requestHandler']> };

createServer(
  createFrontendExpressApp({
    clientDir: resolve(build, 'client'),
    assetsDir: resolve(build, 'client/assets'),
    requestHandler: built.app,
  }),
).listen(Number(process.env.PORT), '127.0.0.1');
