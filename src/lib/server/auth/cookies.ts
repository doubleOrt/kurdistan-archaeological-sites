import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, getAdminBySessionId, type SessionAdmin } from "./session";

/**
 * Reads the session cookie from the current request and resolves it to an
 * admin, or null if not logged in / session invalid or expired.
 *
 * Use this at the top of any admin route handler or server component that
 * needs to know who's logged in (or require that someone is).
 */
export async function getCurrentAdmin(): Promise<SessionAdmin | null> {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionId) return null;
  return getAdminBySessionId(sessionId);
}

export async function setSessionCookie(sessionId: string, expiresAt: Date) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, sessionId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSessionCookieValue(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
}
