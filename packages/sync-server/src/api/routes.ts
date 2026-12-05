import type { IncomingMessage, ServerResponse } from 'node:http';
import type pino from 'pino';
import { type AuthRateLimiter, authClientIp } from '../auth-rate-limit.js';
import type { Config } from '../config.js';
import type { ImageDeps } from '../images.js';
import type { RoomManager } from '../RoomManager.js';
import type { UserStore } from '../users.js';
import { type ApiDeps, createApiApp } from './app.js';

const MAX_BODY_BYTES = 1_000_000;

/** Thrown when a request body exceeds MAX_BODY_BYTES. Carries a stable
 * code so the server boundary can answer 413 instead of a bare 400. */
export class BodyTooLargeError extends Error {
  readonly code = 'BODY_TOO_LARGE';
  constructor(readonly receivedBytes: number) {
    super(`Request body exceeds the ${MAX_BODY_BYTES} byte limit`);
    this.name = 'BodyTooLargeError';
  }
}

export type ApiBridgeOptions = {
  /** Shared per-process API deps (metrics, health, version). */
  apiDeps?: ApiDeps;
  authRateLimiter: AuthRateLimiter;
  /** When set, every request is logged as one JSON access line. */
  log?: pino.Logger;
};

/** Bridges Node's HTTP server to Elysia's standard Request/Response handler. */
export async function handleApiRequest(
  req: IncomingMessage,
  res: ServerResponse,
  manager: RoomManager,
  config: Config,
  images: ImageDeps,
  users: UserStore,
  options: ApiBridgeOptions,
): Promise<void> {
  const started = Date.now();
  res.setHeader('access-control-allow-origin', '*');
  res.setHeader(
    'access-control-allow-headers',
    'content-type, authorization, x-user-token',
  );
  res.setHeader(
    'access-control-allow-methods',
    'GET, POST, PATCH, DELETE, OPTIONS',
  );
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const url = new URL(
    `http://${req.headers.host ?? 'localhost'}${req.url ?? '/'}`,
  );
  const method = req.method ?? 'GET';
  res.once('finish', () =>
    options.log?.info(
      {
        method,
        path: url.pathname,
        status: res.statusCode,
        durationMs: Date.now() - started,
      },
      'http request',
    ),
  );
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value)
      headers.set(key, Array.isArray(value) ? value.join(', ') : value);
  }
  const retryAfter = await options.authRateLimiter.retryAfter(
    method,
    url.pathname,
    authClientIp(
      req.socket.remoteAddress,
      headers.get('x-forwarded-for') ?? undefined,
      config.authTrustedProxyIp,
    ),
  );
  if (retryAfter) {
    res.statusCode = 429;
    res.setHeader('content-type', 'application/json');
    res.setHeader('retry-after', retryAfter);
    res.setHeader('access-control-expose-headers', 'Retry-After');
    res.setHeader('cache-control', 'no-store');
    options.apiDeps?.metrics?.incHttp(method, url.pathname, 429);
    res.end(
      JSON.stringify({
        error: 'Too many requests. Try again later.',
        code: 'RATE_LIMITED',
      }),
    );
    return;
  }
  // Track length incrementally: re-concatenating per chunk is O(n²) on
  // large bodies and invites slow-loris memory pressure.
  const chunks: Buffer[] = [];
  let receivedBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    receivedBytes += buf.length;
    if (receivedBytes > MAX_BODY_BYTES)
      throw new BodyTooLargeError(receivedBytes);
    chunks.push(buf);
  }
  const body =
    chunks.length && req.method !== 'GET' && req.method !== 'HEAD'
      ? Buffer.concat(chunks)
      : undefined;

  const request = new Request(url, { method, headers, body });
  const response = await createApiApp(
    manager,
    config,
    images,
    users,
    options.apiDeps,
  ).handle(request);
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });
  res.end(Buffer.from(await response.arrayBuffer()));
}
