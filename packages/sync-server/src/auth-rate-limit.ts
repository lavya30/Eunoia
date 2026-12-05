import { isIP } from 'node:net';
import { Redis } from 'ioredis';

const limits = new Map([
  ['POST /api/auth/login', 10],
  ['POST /api/auth/register', 5],
  ['POST /api/auth/forgot', 5],
  ['POST /api/auth/reset', 10],
  ['GET /api/auth/sso/start', 30],
  ['GET /api/auth/sso/callback', 30],
  ['GET /api/auth/me', 120],
  ['PATCH /api/auth/me', 30],
  ['POST /api/rooms/:roomId/unlock', 10],
]);

const windowMs = 60_000;
const maxLocalCounters = 50_000;
const increment = `
  local count = redis.call('INCR', KEYS[1])
  if count == 1 then redis.call('EXPIRE', KEYS[1], 60) end
  return count
`;

function canonicalIp(address?: string): string | undefined {
  if (!address || address.includes('%') || !isIP(address)) return undefined;
  if (isIP(address) === 4) return address;
  const ipv6 = new URL(`http://[${address}]`).hostname.slice(1, -1);
  const mapped = /^::ffff:([0-9a-f]+):([0-9a-f]+)$/.exec(ipv6);
  if (!mapped) return ipv6;
  const high = Number.parseInt(mapped[1], 16);
  const low = Number.parseInt(mapped[2], 16);
  return [high >> 8, high & 255, low >> 8, low & 255].join('.');
}

export function authClientIp(
  peer?: string,
  forwarded?: string,
  proxy?: string,
) {
  const direct = canonicalIp(peer);
  if (direct && proxy && direct === canonicalIp(proxy)) {
    // Only trust the last hop appended by the configured reverse proxy.
    return canonicalIp(forwarded?.split(',').at(-1)?.trim()) ?? direct;
  }
  return direct ?? 'unknown';
}

export class AuthRateLimiter {
  private minute = -1;
  private readonly counts = new Map<string, number>();
  private readonly redis?: Redis;

  constructor(redisUrl?: string) {
    if (redisUrl) {
      this.redis = new Redis(redisUrl, {
        lazyConnect: true,
        maxRetriesPerRequest: 0,
        commandTimeout: 500,
      });
    }
  }

  async retryAfter(
    method: string,
    pathname: string,
    ip: string,
    now = Date.now(),
  ) {
    const path = pathname
      .replace(/\/$/, '')
      .replace(/^\/api\/rooms\/[^/]+\/unlock$/, '/api/rooms/:roomId/unlock');
    const route = `${method === 'HEAD' ? 'GET' : method} ${path}`;
    const limit = limits.get(route);
    if (!limit) return 0;

    const minute = Math.floor(now / windowMs);
    if (minute !== this.minute) {
      this.counts.clear();
      this.minute = minute;
    }
    const key = `${route}:${ip}`;
    const count = this.counts.get(key) ?? 0;
    const remaining = Math.ceil(((minute + 1) * windowMs - now) / 1000);
    if (count >= limit || (!count && this.counts.size >= maxLocalCounters))
      return remaining;
    this.counts.set(key, count + 1);

    // Maintain the local budget even while Redis is healthy, so a connection
    // failure cannot grant a fresh allowance on this server.
    if (this.redis) {
      try {
        const total = await this.redis.eval(
          increment,
          1,
          `eunoia:auth:${minute}:${key}`,
        );
        if (Number(total) > limit) return remaining;
      } catch {
        // Auth remains available with per-process limits during a Redis outage.
      }
    }
    return 0;
  }

  close() {
    this.redis?.disconnect();
  }
}
