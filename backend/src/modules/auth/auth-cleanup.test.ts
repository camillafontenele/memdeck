import { beforeEach, describe, expect, it, vi } from 'vitest';

type TemporaryRecord = { id: string; expiresAt: number };

const database = vi.hoisted(() => ({ $executeRaw: vi.fn() }));
vi.mock('../../lib/prisma.js', () => ({ prisma: database }));

import { cleanupExpiredAuthRecords } from './auth-cleanup.js';

describe('authentication temporary-record cleanup', () => {
  const records: Record<string, TemporaryRecord[]> = {};

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-11-13T18:00:00.000Z'));
    records.OAuthTransaction = [
      { id: 'transaction-expired-1', expiresAt: Date.now() - 2_000 },
      { id: 'transaction-expired-2', expiresAt: Date.now() - 1_000 },
      { id: 'transaction-valid', expiresAt: Date.now() + 1_000 },
    ];
    records.OAuthDelivery = [
      { id: 'delivery-expired-1', expiresAt: Date.now() - 2_000 },
      { id: 'delivery-expired-2', expiresAt: Date.now() - 1_000 },
      { id: 'delivery-valid', expiresAt: Date.now() + 1_000 },
    ];
    records.AuthRateLimit = [
      { id: 'rate-expired-1', expiresAt: Date.now() - 2_000 },
      { id: 'rate-expired-2', expiresAt: Date.now() - 1_000 },
      { id: 'rate-valid', expiresAt: Date.now() + 1_000 },
    ];
    database.$executeRaw.mockImplementation(async (query: { strings: TemplateStringsArray; values: unknown[] }) => {
      const text = query.strings.join(' ');
      const table = ['OAuthTransaction', 'OAuthDelivery', 'AuthRateLimit'].find(name => text.includes(`"${name}"`));
      if (!table) throw new Error('Unexpected cleanup query.');
      const batchSize = Number(query.values.at(-1));
      const expired = records[table].filter(record => record.expiresAt <= Date.now()).slice(0, batchSize);
      records[table] = records[table].filter(record => !expired.includes(record));
      return expired.length;
    });
  });

  it('removes expired records in bounded batches and preserves valid records', async () => {
    await expect(cleanupExpiredAuthRecords(1)).resolves.toEqual({ oauthTransactions: 1, oauthDeliveries: 1, rateLimits: 1 });
    for (const table of Object.values(records)) {
      expect(table.map(record => record.id)).toContainEqual(expect.stringMatching(/valid$/));
      expect(table).toHaveLength(2);
    }
    await expect(cleanupExpiredAuthRecords(10)).resolves.toEqual({ oauthTransactions: 1, oauthDeliveries: 1, rateLimits: 1 });
    for (const table of Object.values(records)) expect(table.map(record => record.id)).toMatchObject([expect.stringMatching(/valid$/)]);
  });

  it('uses PostgreSQL time and locked, bounded selections for every table', async () => {
    await cleanupExpiredAuthRecords(25);
    expect(database.$executeRaw).toHaveBeenCalledTimes(3);
    for (const [query] of database.$executeRaw.mock.calls as [[{ strings: TemplateStringsArray; values: unknown[] }]]) {
      const text = query.strings.join(' ');
      expect(text).toContain('"expiresAt" <= NOW()');
      expect(text).toContain('FOR UPDATE SKIP LOCKED');
      expect(text).toContain('LIMIT');
      expect(query.values).toContain(25);
    }
  });

  it('rejects unsafe batch sizes', async () => {
    await expect(cleanupExpiredAuthRecords(0)).rejects.toThrow('batchSize');
    await expect(cleanupExpiredAuthRecords(1_001)).rejects.toThrow('batchSize');
  });
});
