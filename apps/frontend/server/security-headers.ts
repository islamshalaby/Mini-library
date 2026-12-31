/**
 * The response headers of TD-075; TDR-022 holds the table. Change a value there,
 * with the owner's approval, before changing it here.
 */
import { randomBytes } from 'node:crypto';

import type { RequestHandler, Response } from 'express';

const EVERY_RESPONSE = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

const HTML_DOCUMENT = {
  'X-Frame-Options': 'DENY',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

/** What a page may load and run; only what carries `nonce` may be inline. */
function contentPolicyFor(nonce: string): string {
  return [
    "default-src 'none'",
    `script-src 'self' 'nonce-${nonce}'`,
    `style-src-elem 'self' 'nonce-${nonce}'`,
    "style-src-attr 'none'",
    "img-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "form-action 'self'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
  ].join('; ');
}

/**
 * Sets the headers of every response at once, and those of an HTML document when
 * the response is about to be written, the first moment its type is known. So a
 * page is covered whoever answers with it.
 *
 * With a content policy, each request gets its own nonce in
 * `res.locals.cspNonce` for the page handler to put in the page.
 */
export function securityHeaders({
  contentPolicy,
}: {
  contentPolicy: boolean;
}): RequestHandler {
  return (_req, res, next) => {
    for (const [name, value] of Object.entries(EVERY_RESPONSE)) {
      res.setHeader(name, value);
    }
    const nonce = contentPolicy
      ? randomBytes(16).toString('base64')
      : undefined;
    res.locals['cspNonce'] = nonce;

    const writeHead = res.writeHead;
    res.writeHead = function (this: Response, ...args: unknown[]) {
      if (isHtml(this)) {
        for (const [name, value] of Object.entries(HTML_DOCUMENT)) {
          this.setHeader(name, value);
        }
        if (nonce) {
          this.setHeader('Content-Security-Policy', contentPolicyFor(nonce));
        }
      }
      return Reflect.apply(writeHead, this, args) as Response;
    } as Response['writeHead'];

    next();
  };
}

function isHtml(res: Response): boolean {
  return String(res.getHeader('content-type') ?? '').startsWith('text/html');
}
