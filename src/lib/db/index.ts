import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

// SQLite required manually creating a `data/` directory, opening a file,
// and enabling WAL mode + foreign_keys pragmas by hand. None of that applies
// to Postgres: the server manages its own storage, write-ahead logging is
// always on, and foreign key constraints are always enforced — there is
// nothing to configure at connection time.
if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL environment variable is not set. Example: " +
      "postgres://user:password@localhost:5432/dbname"
  );
}

// A pool (rather than a single client) lets Next.js reuse connections across
// requests instead of opening a new one per request.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Same exported shape as before, so the rest of the app (repositories, route
// handlers, business logic) does not need to change.
export const db = drizzle(pool, { schema });

// Exported in case the app needs to close connections explicitly (e.g. in
// tests or on graceful shutdown). Safe to ignore otherwise.
export const pgPool = pool;