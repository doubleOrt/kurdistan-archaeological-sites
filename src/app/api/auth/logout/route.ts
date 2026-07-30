import { NextResponse } from "next/server";
import { getSessionCookieValue, clearSessionCookie } from "@/lib/server/auth/cookies";
import { deleteSession } from "@/lib/server/auth/session";

export async function POST() {
  const sessionId = await getSessionCookieValue();
  if (sessionId) {
    await deleteSession(sessionId);
  }
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
