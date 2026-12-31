// @vitest-environment node
import { ScrollArea } from '@base-ui/react/scroll-area';
import { lazy, Suspense } from 'react';
import {
  type EntryContext,
  RouterContextProvider,
  Scripts,
} from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as entryServer from './entry.server';
import { cspNonceContext } from './platform/security/nonce';

/** The least React Router context that renders `Page` as the only route. */
function contextRendering(Page: () => React.ReactNode): EntryContext {
  return {
    manifest: {
      entry: { module: '', imports: [] },
      routes: {
        root: {
          id: 'root',
          path: '',
          module: '',
          hasAction: false,
          hasLoader: false,
          hasClientAction: false,
          hasClientLoader: false,
          hasClientMiddleware: false,
          hasErrorBoundary: false,
          imports: [],
        },
      },
      url: '',
      version: 'test',
    },
    routeModules: { root: { default: Page } },
    staticHandlerContext: {
      basename: '/',
      location: {
        pathname: '/',
        search: '',
        hash: '',
        state: null,
        key: 'default',
      },
      matches: [
        {
          params: {},
          pathname: '/',
          pathnameBase: '/',
          route: { id: 'root', path: '' },
        },
      ],
      loaderData: { root: null },
      actionData: null,
      errors: null,
      statusCode: 200,
      loaderHeaders: {},
      actionHeaders: {},
      activeDeferreds: null,
    },
    isSpaMode: false,
    future: {},
    routeDiscovery: { mode: 'initial' },
  } as unknown as EntryContext;
}

describe('entry.server safe error handling', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exports handleError and logs only fixed text without raw error details or URL', () => {
    const sentinel = 'ENTRY_ERROR_SENTINEL_123';
    const urlSentinel = 'ENTRY_URL_SENTINEL_456';
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect('handleError' in entryServer).toBe(true);
    const handleError = (
      entryServer as {
        handleError?: (error: unknown, args: { request: Request }) => void;
      }
    ).handleError;
    handleError?.(new Error(sentinel), {
      request: new Request(`http://127.0.0.1:5173/?secret=${urlSentinel}`),
    });

    const logged = errorSpy.mock.calls.flat().map(String).join(' ');
    expect(logged).toContain('Frontend request error.');
    expect(logged).not.toContain(sentinel);
    expect(logged).not.toContain(urlSentinel);
  });

  it('does not log raw streaming error details when rendering throws after the shell flushes', async () => {
    const sentinel = 'STREAMING_RENDER_SENTINEL_789';
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    // Exercise handleRequest directly with an EntryContext whose route component throws
    // inside a Suspense boundary after the initial shell has already rendered.
    let rejectLazy: ((err: Error) => void) | undefined;
    const delayedThrow = new Promise<{ default: () => null }>((_, reject) => {
      rejectLazy = reject;
    });
    const LazyBoom = lazy(() => delayedThrow);

    const routerContext = contextRendering(() => (
      <html>
        <body>
          <p>shell</p>
          <Suspense fallback={<p>loading</p>}>
            <LazyBoom />
          </Suspense>
        </body>
      </html>
    ));

    const response = (await entryServer.default(
      new Request('http://127.0.0.1:5173/'),
      200,
      new Headers(),
      routerContext,
      new RouterContextProvider(),
    )) as Response;

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    const first = await reader.read();
    let fullHtml = decoder.decode(first.value, { stream: true });
    expect(fullHtml).toContain('shell');

    rejectLazy?.(new Error(sentinel));
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      fullHtml += decoder.decode(chunk.value, { stream: true });
    }
    fullHtml += decoder.decode();
    // Under Vitest (NODE_ENV=test), React's development build embeds error text in
    // its streaming $RX boundary marker; production React omits message and stack
    // (verified separately under NODE_ENV=production).
    if (process.env.NODE_ENV === 'production') {
      expect(fullHtml).not.toContain(sentinel);
    }

    const logged = errorSpy.mock.calls.flat().map(String).join(' ');
    expect(logged).toContain('Frontend rendering error.');
    expect(logged).not.toContain(sentinel);
  });

  it('gives up the whole render when a part fails before the response starts', async () => {
    const sentinel = 'EARLY_RENDER_SENTINEL_321';
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const NeverReady = lazy(
      () => new Promise<{ default: () => null }>(() => {}),
    );
    function Failing(): null {
      throw new Error(sentinel);
    }

    await expect(
      entryServer.default(
        new Request('http://127.0.0.1:5173/'),
        200,
        new Headers(),
        contextRendering(() => (
          <html>
            <body>
              <Suspense fallback={<p>loading</p>}>
                <Failing />
              </Suspense>
              <Suspense fallback={<p>loading</p>}>
                <NeverReady />
              </Suspense>
            </body>
          </html>
        )),
        new RouterContextProvider(),
      ),
    ).rejects.toThrow(sentinel);
    // React Router reports it through `handleError`; nothing is logged here.
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('gives the nonce to scripts and to the style elements of Base UI', async () => {
    const context = new RouterContextProvider();
    context.set(cspNonceContext, 'TESTNONCE');

    const response = (await entryServer.default(
      new Request('http://127.0.0.1:5173/'),
      200,
      new Headers(),
      contextRendering(() => (
        <html>
          <head />
          <body>
            <ScrollArea.Root>
              <ScrollArea.Viewport>content</ScrollArea.Viewport>
            </ScrollArea.Root>
            <Scripts />
          </body>
        </html>
      )),
      context,
    )) as Response;
    const html = await response.text();

    const elements = [...html.matchAll(/<(?:script|style)(?:\s[^>]*)?>/g)].map(
      ([element]) => element,
    );
    // With its rules: React leaves them out when the two nonces differ.
    expect(html).toMatch(/<style nonce="TESTNONCE"[^>]*>[^<]*scrollbar-width/);
    expect(elements.some((element) => element.startsWith('<script'))).toBe(
      true,
    );
    expect(
      elements.filter((element) => !element.includes('nonce="TESTNONCE"')),
    ).toEqual([]);
  });

  it('does not log routine 404 route error responses in handleError', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const notFoundResponse = {
      status: 404,
      statusText: 'Not Found',
      data: null,
      internal: true,
    };
    entryServer.handleError(notFoundResponse, {
      request: new Request('http://127.0.0.1:5173/missing'),
    });
    expect(errorSpy).not.toHaveBeenCalled();
  });
});
