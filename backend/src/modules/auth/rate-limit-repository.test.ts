import { beforeEach, describe, expect, it, vi } from 'vitest';
import { digest } from './oauth-store.js';

const database = vi.hoisted(() => ({ $queryRaw: vi.fn() }));
vi.mock('../../lib/prisma.js', () => ({ prisma: database }));

import { consumeRateLimit } from './rate-limit-repository.js';

describe('shared PostgreSQL rate limit repository', () => {
  beforeEach(() => vi.clearAllMocks());

  it('allows only the configured number of concurrent requests', async () => {
    let count = 0;
    database.$queryRaw.mockImplementation(async () => [{ count: ++count, expiresAt: new Date(Date.now() + 60_000) }]);
    const results = await Promise.all(Array.from({ length: 8 }, () => consumeRateLimit('login-ip', '192.0.2.1', 5, 60_000)));
    expect(results.filter(result => result.allowed)).toHaveLength(5);
    expect(results.filter(result => !result.allowed)).toHaveLength(3);
  });

  it('uses a single atomic upsert that resets expired windows', async () => {
    database.$queryRaw.mockResolvedValue([{ count: 1, expiresAt: new Date(Date.now() + 60_000) }]);
    await expect(consumeRateLimit('account', 'ana@example.com', 10, 60_000)).resolves.toMatchObject({ allowed: true });
    const query = database.$queryRaw.mock.calls[0][0] as { strings: TemplateStringsArray; values: unknown[] };
    const text = query.strings.join(' ');
    expect(text).toContain('INSERT INTO "AuthRateLimit"');
    expect(text).toContain('ON CONFLICT ("keyHash") DO UPDATE');
    expect(text).toContain('"expiresAt" <= NOW() THEN 1');
    expect(text).toContain('RETURNING "count", "expiresAt"');
    expect(query.values).toContain(digest('account\u0000ana@example.com'));
  });

  it('keeps scopes and normalized account keys isolated', async () => {
    database.$queryRaw.mockResolvedValue([{ count: 1, expiresAt: new Date(Date.now() + 60_000) }]);
    await consumeRateLimit('account', 'ana@example.com', 10, 60_000);
    await consumeRateLimit('login-ip', 'ana@example.com', 30, 60_000);
    const first = database.$queryRaw.mock.calls[0][0] as { values: unknown[] };
    const second = database.$queryRaw.mock.calls[1][0] as { values: unknown[] };
    expect(first.values[0]).not.toEqual(second.values[0]);
  });
});
