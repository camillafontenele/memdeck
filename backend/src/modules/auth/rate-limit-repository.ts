import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { digest } from './oauth-store.js';

type RateLimitRow = { count: number; expiresAt: Date };

export type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

export async function consumeRateLimit(
  scope: string,
  key: string,
  max: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const keyHash = digest(`${scope}\u0000${key}`);
  const rows = await prisma.$queryRaw<RateLimitRow[]>(Prisma.sql`
    INSERT INTO "AuthRateLimit" ("keyHash", "count", "expiresAt", "createdAt")
    VALUES (${keyHash}, 1, NOW() + (${windowMs} * INTERVAL '1 millisecond'), NOW())
    ON CONFLICT ("keyHash") DO UPDATE
    SET "count" = CASE
          WHEN "AuthRateLimit"."expiresAt" <= NOW() THEN 1
          ELSE "AuthRateLimit"."count" + 1
        END,
        "expiresAt" = CASE
          WHEN "AuthRateLimit"."expiresAt" <= NOW() THEN NOW() + (${windowMs} * INTERVAL '1 millisecond')
          ELSE "AuthRateLimit"."expiresAt"
        END
    RETURNING "count", "expiresAt"
  `);
  const result = rows[0];

  if (!result) throw new Error('Rate limit storage did not return a result.');

  return {
    allowed: result.count <= max,
    retryAfterSeconds: Math.max(1, Math.ceil((result.expiresAt.getTime() - Date.now()) / 1000)),
  };
}
