import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { findAdminByUsername, verifyPassword, createSession } from "@/lib/server/auth/session";
import { setSessionCookie } from "@/lib/server/auth/cookies";

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Username and password are required" }, { status: 400 });
  }

  const { username, password } = parsed.data;

  const admin = await findAdminByUsername(username);

  // Deliberately use the same generic error message whether the username
  // doesn't exist or the password is wrong — don't leak which one failed,
  // since that helps an attacker enumerate valid usernames.
  const genericError = NextResponse.json({ error: "Invalid username or password" }, { status: 401 });

  if (!admin) return genericError;

  const valid = await verifyPassword(password, admin.passwordHash);
  if (!valid) return genericError;

  const { id: sessionId, expiresAt } = await createSession(admin.id);
  await setSessionCookie(sessionId, expiresAt);

  return NextResponse.json({ admin: { id: admin.id, username: admin.username } });
}
