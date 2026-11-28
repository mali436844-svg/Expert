import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const globalForDb = globalThis as typeof globalThis & {
  __ajSaloonPool?: Pool;
  __ajSaloonDb?: NodePgDatabase;
};

function createPool(): Pool {
  // Support both individual DB_* vars (preferred - avoids URI parsing issues)
  // and legacy DATABASE_URL for backwards compat
  const host = process.env.DB_HOST;
  const port = process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 5432;
  const database = process.env.DB_NAME ?? "postgres";
  const user = process.env.DB_USER;
  const password = process.env.DB_PASS;
  const databaseUrl = process.env.DATABASE_URL;

  if (!host && !databaseUrl) {
    throw new Error(
      "Database not configured. Set DB_HOST/DB_USER/DB_PASS/DB_NAME in .env"
    );
  }

  if (host && user && password) {
    // Use individual params — safe for any special chars in password
    const isLocal =
      host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0";
    return new Pool({
      host,
      port,
      database,
      user,
      password,
      ssl: isLocal ? undefined : { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 20000,
      connectionTimeoutMillis: 15000,
    });
  }

  // Fallback: DATABASE_URL (only works when password has no special chars)
  const localPattern = new RegExp("@(localhost|127\\.0\\.0\\.1|0\\.0\\.0\\.0)(:|/|$)", "i");
  const isLocal = localPattern.test(databaseUrl!);
  return new Pool({
    connectionString: databaseUrl,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 20000,
    connectionTimeoutMillis: 15000,
  });
}

function getPool(): Pool {
  if (!globalForDb.__ajSaloonPool) {
    globalForDb.__ajSaloonPool = createPool();
  }
  return globalForDb.__ajSaloonPool;
}

function getDb(): NodePgDatabase {
  if (!globalForDb.__ajSaloonDb) {
    globalForDb.__ajSaloonDb = drizzle(getPool());
  }
  return globalForDb.__ajSaloonDb;
}

// Lazy proxies — no DB connection until first actual use
export const pool = new Proxy({} as Pool, {
  get(_target, prop) {
    const instance = getPool();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export const db = new Proxy({} as NodePgDatabase, {
  get(_target, prop) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
