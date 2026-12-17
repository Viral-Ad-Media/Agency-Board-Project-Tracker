import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type AppDatabase = NodePgDatabase<typeof schema>;

type GlobalDbCache = typeof globalThis & {
  __agencyBoardPgPool?: Pool;
  __agencyBoardDb?: AppDatabase;
};

const globalCache = globalThis as GlobalDbCache;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function buildPoolConfig(connectionString: string) {
  const needsNeonSsl =
    connectionString.includes(".neon.tech") && !/[?&]sslmode=/i.test(connectionString);

  return {
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ...(needsNeonSsl ? { ssl: { rejectUnauthorized: true } } : {}),
  };
}

export function getPool(): Pool {
  if (!globalCache.__agencyBoardPgPool) {
    const connectionString = process.env.DATABASE_URL?.trim();
    if (!connectionString) {
      throw new Error("DATABASE_URL is not configured.");
    }
    globalCache.__agencyBoardPgPool = new Pool(buildPoolConfig(connectionString));
  }
  return globalCache.__agencyBoardPgPool;
}

export function getDb(): AppDatabase {
  if (!globalCache.__agencyBoardDb) {
    globalCache.__agencyBoardDb = drizzle(getPool(), { schema });
  }
  return globalCache.__agencyBoardDb;
}

export * from "./schema";
