import { describe, expect, test } from 'bun:test';
import { AuthRateLimiter, authClientIp } from '../src/auth-rate-limit.js';

describe('auth rate limits', () => {
  test('uses the peer IP unless the direct proxy is trusted', () => {
    const chain = '192.0.2.4, 198.51.100.3';
    expect(authClientIp('127.0.0.2', chain, '127.0.0.1')).toBe('127.0.0.2');
    expect(authClientIp('::ffff:127.0.0.1', chain, '127.0.0.1')).toBe(
      '198.51.100.3',
    );
    expect(authClientIp('127.0.0.1', 'malformed', '127.0.0.1')).toBe(
      '127.0.0.1',
    );
    expect(authClientIp('2001:0db8::1')).toBe('2001:db8::1');
  });

  test('isolates budgets by client and action and resets at the next minute', async () => {
    const limiter = new AuthRateLimiter();
    const take = (ip: string, path: string, now = 2_100) =>
      limiter.retryAfter('POST', path, ip, now);
    for (let i = 0; i < 10; i++)
      expect(await take('a', '/api/auth/login')).toBe(0);
    expect(await take('a', '/api/auth/login/')).toBe(58);
    expect(await take('b', '/api/auth/login')).toBe(0);
    expect(await take('a', '/api/auth/reset')).toBe(0);
    expect(await take('a', '/api/auth/login', 60_000)).toBe(0);
  });

  test('room unlocks share one budget across rooms', async () => {
    const limiter = new AuthRateLimiter();
    for (let i = 0; i < 11; i++) {
      const delay = await limiter.retryAfter(
        'POST',
        `/api/rooms/${i}/unlock`,
        'a',
        0,
      );
      expect(delay).toBe(i === 10 ? 60 : 0);
    }
  });

  test.skipIf(!process.env.TEST_REDIS_URL)(
    'replicas share one atomic quota under concurrent requests',
    async () => {
      const replicas = [
        new AuthRateLimiter(process.env.TEST_REDIS_URL),
        new AuthRateLimiter(process.env.TEST_REDIS_URL),
      ];
      const client = crypto.randomUUID();
      try {
        const delays = await Promise.all(
          Array.from({ length: 8 }, (_, i) =>
            replicas[i % 2].retryAfter('POST', '/api/auth/register', client, 0),
          ),
        );
        expect(delays.filter((delay) => delay === 0)).toHaveLength(5);
        expect(delays.filter((delay) => delay === 60)).toHaveLength(3);
      } finally {
        for (const replica of replicas) replica.close();
      }
    },
  );
});
