import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';

const defaultBatchSize = 100;
const maxBatchSize = 1_000;

function validateBatchSize(batchSize: number) {
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > maxBatchSize) {
    throw new Error(`batchSize must be an integer between 1 and ${maxBatchSize}.`);
  }
}

async function deleteExpiredOAuthTransactions(batchSize: number) {
  return prisma.$executeRaw(Prisma.sql`
    WITH expired AS (
      SELECT "stateHash"
      FROM "OAuthTransaction"
      WHERE "expiresAt" <= NOW()
      ORDER BY "expiresAt"
      FOR UPDATE SKIP LOCKED
      LIMIT ${batchSize}
    )
    DELETE FROM "OAuthTransaction"
    USING expired
    WHERE "OAuthTransaction"."stateHash" = expired."stateHash"
  `);
}

async function deleteExpiredOAuthDeliveries(batchSize: number) {
  return prisma.$executeRaw(Prisma.sql`
    WITH expired AS (
      SELECT "codeHash"
      FROM "OAuthDelivery"
      WHERE "expiresAt" <= NOW()
      ORDER BY "expiresAt"
      FOR UPDATE SKIP LOCKED
      LIMIT ${batchSize}
    )
    DELETE FROM "OAuthDelivery"
    USING expired
    WHERE "OAuthDelivery"."codeHash" = expired."codeHash"
  `);
}

async function deleteExpiredAuthRateLimits(batchSize: number) {
  return prisma.$executeRaw(Prisma.sql`
    WITH expired AS (
      SELECT "keyHash"
      FROM "AuthRateLimit"
      WHERE "expiresAt" <= NOW()
      ORDER BY "expiresAt"
      FOR UPDATE SKIP LOCKED
      LIMIT ${batchSize}
    )
    DELETE FROM "AuthRateLimit"
    USING expired
    WHERE "AuthRateLimit"."keyHash" = expired."keyHash"
  `);
}

export async function cleanupExpiredAuthRecords(batchSize = defaultBatchSize) {
  validateBatchSize(batchSize);
  const oauthTransactions = await deleteExpiredOAuthTransactions(batchSize);
  const oauthDeliveries = await deleteExpiredOAuthDeliveries(batchSize);
  const rateLimits = await deleteExpiredAuthRateLimits(batchSize);

  return { oauthTransactions, oauthDeliveries, rateLimits };
}
