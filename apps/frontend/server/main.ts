import { realpathSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import compression from 'compression';
import express, {
  type Express,
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import {
  FrontendConfigValidationError,
  type FrontendMode,
  validateFrontendConfig,
} from './config.ts';
import { securityHeaders } from './security-headers.ts';

const STARTUP_FAILURE_MESSAGE = 'Failed to start frontend server.';
const INVALID_MODE_MESSAGE = 'Invalid frontend server mode.';

/** The methods React Router can answer with a page. */
const PAGE_METHODS = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE']);
/** An encoded line break. React Router matches no route against an address holding one. */
const ENCODED_LINE_BREAK = /%0A|%0D|%E2%80%A[89]/gi;

export interface FrontendExpressOptions {
  clientDir?: string;
  assetsDir?: string;
  devMiddlewares?: RequestHandler;
  requestHandler?: RequestHandler;
  /** Off only for the development server, whose reload client it would stop. */
  contentPolicy?: boolean;
}

export interface StartFrontendOptions {
  env: Record<string, unknown>;
  mode: FrontendMode;
  requestHandler?: RequestHandler;
}

export interface RunningFrontendServer {
  port: number;
  host: string;
  close: () => Promise<void>;
}

function hasMalformedPercentEncoding(value: string): boolean {
  for (const segment of value.split('/')) {
    try {
      decodeURIComponent(segment);
    } catch {
      return true;
    }
  }
  return false;
}

/**
 * Rejects malformed percent-encoded paths (and `/__manifest?paths=...` values)
 * before React Router's `decodePath` can log them via `console.warn`.
 */
function rejectMalformedPaths(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const questionIndex = req.originalUrl.indexOf('?');
  const rawPath =
    questionIndex === -1
      ? req.originalUrl
      : req.originalUrl.slice(0, questionIndex);
  if (hasMalformedPercentEncoding(rawPath)) {
    res.status(400).type('text/plain').send('Bad Request');
    return;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(`http://localhost${req.originalUrl}`);
  } catch {
    res.status(400).type('text/plain').send('Bad Request');
    return;
  }

  if (hasMalformedPercentEncoding(parsedUrl.pathname)) {
    res.status(400).type('text/plain').send('Bad Request');
    return;
  }

  if (parsedUrl.pathname === '/__manifest') {
    for (const pathsValue of parsedUrl.searchParams.getAll('paths')) {
      for (const pathItem of pathsValue.split(',')) {
        if (hasMalformedPercentEncoding(pathItem)) {
          res.status(400).type('text/plain').send('Bad Request');
          return;
        }
      }
    }
    if (parsedUrl.search.length > 1) {
      for (const rawPair of parsedUrl.search.slice(1).split('&')) {
        const eq = rawPair.indexOf('=');
        if (eq === -1) continue;
        let decodedKey: string;
        try {
          decodedKey = decodeURIComponent(
            rawPair.slice(0, eq).replaceAll('+', ' '),
          );
        } catch {
          res.status(400).type('text/plain').send('Bad Request');
          return;
        }
        if (
          decodedKey === 'paths' &&
          hasMalformedPercentEncoding(
            rawPair.slice(eq + 1).replaceAll(',', '/'),
          )
        ) {
          res.status(400).type('text/plain').send('Bad Request');
          return;
        }
      }
    }
  }
  next();
}

/**
 * Answers what React Router cannot draw a page for, which it would otherwise
 * explain in its own words. An unknown method is refused. An address with a
 * line break is sent to the same address without it, and is found missing there.
 */
function answerUndrawableRequests(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!PAGE_METHODS.has(req.method)) {
    res.status(405).set('Allow', 'GET, HEAD');
    res.type('text/plain').send('Method Not Allowed');
    return;
  }
  const { pathname, search } = new URL(`http://localhost${req.originalUrl}`);
  const cleaned = pathname.replace(ENCODED_LINE_BREAK, '');
  if (cleaned !== pathname) {
    // One leading slash, so that the new address can never name another site.
    res.location(`${cleaned.replace(/^\/+/, '/')}${search}`);
    res.status(302).end();
    return;
  }
  next();
}

/** Parses the explicit launcher mode argument (`--mode development|production`). */
export function parseServerMode(args: string[]): FrontendMode {
  if (
    args.length !== 2 ||
    args[0] !== '--mode' ||
    (args[1] !== 'development' && args[1] !== 'production')
  ) {
    throw new Error(INVALID_MODE_MESSAGE);
  }
  return args[1];
}

/** Creates the Express application with safe static handling and fixed error diagnostics. */
export function createFrontendExpressApp(
  options: FrontendExpressOptions = {},
): Express {
  const app = express();
  app.disable('x-powered-by');
  // First, so that no answer below, a refusal or an error, can go without them.
  app.use(securityHeaders({ contentPolicy: options.contentPolicy ?? true }));
  app.use(compression());
  app.use(rejectMalformedPaths);
  app.use(answerUndrawableRequests);

  if (options.devMiddlewares) {
    app.use(options.devMiddlewares);
  }

  if (options.assetsDir) {
    app.use(
      '/assets',
      express.static(options.assetsDir, { immutable: true, maxAge: '1y' }),
    );
    app.use('/assets', (_req: Request, res: Response) => {
      res.status(404).type('text/plain').send('Not Found');
    });
  }

  if (options.clientDir) {
    app.use(express.static(options.clientDir, { maxAge: '1h' }));
  }

  if (options.requestHandler) {
    app.use(options.requestHandler);
  }

  app.use(
    (_err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      void _err;
      void _req;
      void _next;
      console.error('Frontend server error.');
      if (res.headersSent) {
        res.destroy();
        return;
      }
      res.status(500).type('text/plain').send('Internal Server Error');
    },
  );

  return app;
}

/** Validates settings, prepares mode-specific middleware, and binds the HTTP server. */
export async function startFrontendServer(
  options: StartFrontendOptions,
): Promise<RunningFrontendServer> {
  const config = validateFrontendConfig(options.env, options.mode);
  process.env.NODE_ENV = config.mode;

  const frontendRoot = resolve(import.meta.dirname, '..');
  const server = createServer();
  let viteClose: (() => Promise<void>) | undefined;
  let app: Express;

  const contentPolicy = config.mode === 'production';

  if (options.requestHandler) {
    app = createFrontendExpressApp({
      requestHandler: options.requestHandler,
      contentPolicy,
    });
  } else if (config.mode === 'development') {
    const vite = await import('vite');
    // Attach HMR WebSocket upgrades to our HTTP server so Vite never opens a
    // second listener on port 24678 across all network interfaces.
    const viteDevServer = await vite.createServer({
      root: frontendRoot,
      server: {
        middlewareMode: true,
        ws: { server },
      },
    });
    viteClose = () => viteDevServer.close();
    const appEntry = resolve(frontendRoot, 'server/app.ts');
    app = createFrontendExpressApp({
      contentPolicy,
      devMiddlewares: viteDevServer.middlewares,
      requestHandler: async (req, res, next) => {
        try {
          const source = (await viteDevServer.ssrLoadModule(appEntry)) as {
            app: RequestHandler;
          };
          return await source.app(req, res, next);
        } catch (error) {
          next(error);
        }
      },
    });
  } else {
    const buildPath = resolve(frontendRoot, 'build/server/index.js');
    const clientDir = resolve(frontendRoot, 'build/client');
    const assetsDir = resolve(clientDir, 'assets');
    const built = (await import(pathToFileURL(buildPath).href)) as {
      app: RequestHandler;
    };
    app = createFrontendExpressApp({
      clientDir,
      assetsDir,
      requestHandler: built.app,
      contentPolicy,
    });
  }

  server.on('request', app);

  try {
    await new Promise<void>((done, reject) => {
      server.once('error', () => {
        reject(new Error(STARTUP_FAILURE_MESSAGE));
      });
      server.listen(config.port, config.host, () => {
        server.removeAllListeners('error');
        done();
      });
    });
  } catch (error) {
    if (viteClose) {
      await viteClose().catch(() => undefined);
    }
    throw error;
  }

  let closed = false;
  const close = async () => {
    if (closed) return;
    closed = true;
    // Close Vite first so open HMR WebSocket connections cannot stall shutdown.
    if (viteClose) {
      await viteClose();
    }
    await new Promise<void>((done) => {
      server.close(() => done());
    });
  };

  return { port: config.port, host: config.host, close };
}

function isMainModule(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

async function runCli(): Promise<void> {
  try {
    const mode = parseServerMode(process.argv.slice(2));
    const running = await startFrontendServer({ env: process.env, mode });
    console.log('Frontend server listening.');

    const shutdown = () => {
      void running.close().then(
        () => process.exit(0),
        () => process.exit(1),
      );
    };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  } catch (error) {
    if (error instanceof FrontendConfigValidationError) {
      console.error(error.message);
    } else if (
      error instanceof Error &&
      error.message === INVALID_MODE_MESSAGE
    ) {
      console.error(INVALID_MODE_MESSAGE);
    } else {
      console.error(STARTUP_FAILURE_MESSAGE);
    }
    process.exit(1);
  }
}

if (isMainModule()) {
  void runCli();
}
