// Applies all .sql migration files in /drizzle, in filename order, to the
// Postgres database. Safe to re-run: drizzle-orm's migrate() tracks applied
// migrations itself (in a `drizzle.__drizzle_migrations` table it creates
// automatically) and skips anything already applied.
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL environment variable is not set. Example: " +
      "postgres://user:password@localhost:5432/dbname",
  );
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const db = drizzle(pool);

const migrationsDir = "./drizzle";

console.log(`Applying migrations from ${migrationsDir}...`);

try {
  await migrate(db, { migrationsFolder: migrationsDir });
  console.log("Migrations applied — database is up to date.");
} catch (err) {
  console.error("Migration failed:", err);
  process.exitCode = 1;
} finally {
  await pool.end();
}
