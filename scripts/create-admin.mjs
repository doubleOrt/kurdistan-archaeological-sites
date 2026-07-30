// Creates (or updates the password of) an admin account.
//
// Usage:
//   ADMIN_USERNAME=toros ADMIN_PASSWORD=yourpassword node --env-file=.env scripts/create-admin.mjs
//
// Using env vars rather than CLI args means the password doesn't appear in
// `ps` output or get written to shell history the way a bare argument
// would. If an admin with the given username already exists, this updates
// their password instead of erroring — handy for resets.
import { Pool } from "pg";
import bcrypt from "bcryptjs";

const username = process.env.ADMIN_USERNAME;
const password = process.env.ADMIN_PASSWORD;

if (!username || !password) {
  console.error(
    "Usage: ADMIN_USERNAME=<username> ADMIN_PASSWORD=<password> node scripts/create-admin.mjs",
  );
  process.exit(1);
}

if (password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL environment variable is not set. Example: " +
      "postgres://user:password@localhost:5432/dbname",
  );
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const BCRYPT_ROUNDS = 12;
const passwordHash = bcrypt.hashSync(password, BCRYPT_ROUNDS);

try {
  const existing = await pool.query(
    "SELECT id FROM admins WHERE username = $1",
    [username],
  );

  if (existing.rows.length > 0) {
    await pool.query(
      "UPDATE admins SET password_hash = $1 WHERE username = $2",
      [passwordHash, username],
    );
    console.log(`Updated password for existing admin "${username}".`);
  } else {
    await pool.query(
      "INSERT INTO admins (username, password_hash, created_at) VALUES ($1, $2, $3)",
      [username, passwordHash, new Date()],
    );
    console.log(`Created new admin "${username}".`);
  }
} finally {
  await pool.end();
}
