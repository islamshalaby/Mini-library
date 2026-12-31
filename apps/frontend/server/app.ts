import { createRequestHandler } from '@react-router/express';
import express from 'express';
import { RouterContextProvider } from 'react-router';

import { cspNonceContext } from '../app/platform/security/nonce';

export const app = express();
app.disable('x-powered-by');

app.use(
  createRequestHandler({
    build: () => import('virtual:react-router/server-build'),
    // Hands the nonce of `server/security-headers.ts` to the page renderer.
    getLoadContext: (_req, res) => {
      const context = new RouterContextProvider();
      context.set(cspNonceContext, res.locals['cspNonce'] ?? null);
      return context;
    },
  }),
);
