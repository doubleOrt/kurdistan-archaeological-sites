import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { db } from "@/lib/db";
import { admins, sessions } from "@/lib/db/schema";
import { eq, lt } from "drizzle-orm";

export const SESSION_COOKIE_NAME = "kurdsites_session";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

// bcrypt cost factor. 12 is a reasonable modern default — strong enough to
// resist offline brute-force at realistic hardware cost, fast enough that
// login doesn't feel slow on a small VPS for a handful of admins.
const BCRYPT_ROUNDS = 12;

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_ROUNDS);
}

export async function verifyPassword(plainPassword: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plainPassword, hash);
}

function generateSessionId(): string {
  // 256 bits of randomness, hex-encoded. Used directly as the cookie value
  // and the session table's primary key — no separate "secret" needed
  // since this token IS the credential (same model as a typical opaque
  // session token).
  return crypto.randomBytes(32).toString("hex");
}

export async function createSession(adminId: number): Promise<{ id: string; expiresAt: Date }> {
  const id = generateSessionId();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS);

  await db.insert(sessions).values({
    id,
    adminId,
    expiresAt,
    createdAt: now,
  });

  return { id, expiresAt };
}

export async function deleteSession(sessionId: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.id, sessionId));
}

export type SessionAdmin = { id: number; username: string };

/**
 * Validates a session token and returns the associated admin, or null if
 * the session doesn't exist or has expired. Also opportunistically cleans
 * up expired sessions on each call rather than needing a separate cron job
 * — cheap enough at this scale (a handful of admins) not to matter.
 */
export async function getAdminBySessionId(sessionId: string): Promise<SessionAdmin | null> {
  if (!sessionId) return null;

  const now = new Date();

  // Lazy cleanup of expired sessions. Fire-and-forget is fine here; no
  // need to block the request on housekeeping.
  db.delete(sessions).where(lt(sessions.expiresAt, now)).catch(() => {});

  const rows = await db
    .select({
      sessionId: sessions.id,
      expiresAt: sessions.expiresAt,
      adminId: admins.id,
      username: admins.username,
    })
    .from(sessions)
    .innerJoin(admins, eq(sessions.adminId, admins.id))
    .where(eq(sessions.id, sessionId));

  const row = rows[0];
  if (!row) return null;
  if (row.expiresAt.getTime() < now.getTime()) return null;

  return { id: row.adminId, username: row.username };
}

export async function findAdminByUsername(username: string) {
  const rows = await db.select().from(admins).where(eq(admins.username, username));
  return rows[0] ?? null;
}

export async function createAdmin(username: string, plainPassword: string) {
  const passwordHash = await hashPassword(plainPassword);
  const result = await db
    .insert(admins)
    .values({
      username,
      passwordHash,
      createdAt: new Date(),
    })
    .returning({ id: admins.id });
  return result[0].id;
}
