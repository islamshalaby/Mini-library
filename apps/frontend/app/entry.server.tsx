import { PassThrough } from 'node:stream';

import type { EntryContext, RouterContextProvider } from 'react-router';
import { CSPProvider } from '@base-ui/react/csp-provider';
import { createReadableStreamFromReadable } from '@react-router/node';
import { isRouteErrorResponse, ServerRouter } from 'react-router';
import { isbot } from 'isbot';
import type { RenderToPipeableStreamOptions } from 'react-dom/server';
import { renderToPipeableStream } from 'react-dom/server';

import { cspNonceContext } from './platform/security/nonce';

export const streamTimeout = 5_000;

/** Replaces React Router's default raw error logger with fixed diagnostic text. */
export function handleError(
  error: unknown,
  { request }: { request: Request },
): void {
  if (request.signal.aborted) {
    return;
  }
  if (isRouteErrorResponse(error) && error.status === 404) {
    return;
  }
  console.error('Frontend request error.');
}

export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
  loadContext: RouterContextProvider,
) {
  // Marks every inline script and style of this page; none without a policy.
  const nonce = loadContext.get(cspNonceContext) ?? undefined;
  // Says what this is before the `HEAD` answer, so that it gets the headers of
  // the page it stands for.
  responseHeaders.set('Content-Type', 'text/html');
  // https://httpwg.org/specs/rfc9110.html#HEAD
  if (request.method.toUpperCase() === 'HEAD') {
    return new Response(null, {
      status: responseStatusCode,
      headers: responseHeaders,
    });
  }

  return new Promise((resolve, reject) => {
    let shellRendered = false;
    let earlyFailure: { error: unknown } | undefined;
    const userAgent = request.headers.get('user-agent');

    // Ensure requests from bots and SPA Mode renders wait for all content to load before responding
    // https://react.dev/reference/react-dom/server/renderToPipeableStream#waiting-for-all-content-to-load-for-crawlers-and-static-generation
    const readyOption: keyof RenderToPipeableStreamOptions =
      (userAgent && isbot(userAgent)) || routerContext.isSpaMode
        ? 'onAllReady'
        : 'onShellReady';

    // Abort the rendering stream after the `streamTimeout` so it has time to
    // flush down the rejected boundaries
    let timeoutId: ReturnType<typeof setTimeout> | undefined = setTimeout(
      () => abort(),
      streamTimeout + 1000,
    );

    const { pipe, abort } = renderToPipeableStream(
      <CSPProvider nonce={nonce}>
        <ServerRouter context={routerContext} url={request.url} nonce={nonce} />
      </CSPProvider>,
      {
        // As an object: React gives a style element only a nonce named for it.
        nonce: { script: nonce, style: nonce },
        [readyOption]() {
          // Nothing is sent yet, so React Router can still draw the localized
          // error page instead of the loading state left by the failed part.
          if (earlyFailure) {
            clearTimeout(timeoutId);
            timeoutId = undefined;
            reject(earlyFailure.error);
            // This response is discarded: stop whatever is still pending in it.
            abort();
            return;
          }
          shellRendered = true;
          const body = new PassThrough({
            final(callback) {
              // Clear the timeout to prevent retaining the closure and memory leak
              clearTimeout(timeoutId);
              timeoutId = undefined;
              callback();
            },
          });
          const stream = createReadableStreamFromReadable(body);

          pipe(body);

          resolve(
            new Response(stream, {
              headers: responseHeaders,
              status: responseStatusCode,
            }),
          );
        },
        onShellError(error: unknown) {
          clearTimeout(timeoutId);
          timeoutId = undefined;
          reject(error);
        },
        onError(error: unknown) {
          responseStatusCode = 500;
          // Log fixed text for streaming errors after the shell flushes.
          // Initial shell errors reject and pass through handleError instead.
          if (shellRendered) {
            console.error('Frontend rendering error.');
          } else {
            earlyFailure ??= { error };
          }
        },
      },
    );
  });
}
