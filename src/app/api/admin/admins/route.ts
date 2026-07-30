import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/server/auth/require-admin";
import { db } from "@/lib/db";
import { admins } from "@/lib/db/schema";
import { hashPassword } from "@/lib/server/auth/session";
import { eq } from "drizzle-orm";

export const GET = requireAdmin(async () => {
  const rows = await db
    .select({ id: admins.id, username: admins.username, createdAt: admins.createdAt })
    .from(admins);
  return NextResponse.json({ admins: rows });
});

const createAdminSchema = z.object({
  username: z.string().min(3).max(50),
  password: z.string().min(8),
});

export const POST = requireAdmin(async (_admin, req: NextRequest) => {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = createAdminSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { username, password } = parsed.data;

  const existing = await db
    .select({ id: admins.id })
    .from(admins)
    .where(eq(admins.username, username));
  if (existing.length > 0) {
    return NextResponse.json({ error: "Username already taken" }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);
  const result = await db
    .insert(admins)
    .values({
      username,
      passwordHash,
      createdAt: new Date(),
    })
    .returning({ id: admins.id });

  return NextResponse.json({ id: result[0].id, username }, { status: 201 });
});
