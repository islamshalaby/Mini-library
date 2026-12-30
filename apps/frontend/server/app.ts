import { createRequestHandler } from '@react-router/express';
import express from 'express';

export const app = express();
app.disable('x-powered-by');

app.use(
  createRequestHandler({
    build: () => import('virtual:react-router/server-build'),
  }),
);
