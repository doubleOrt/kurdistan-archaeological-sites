import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { siteContent } from "@/lib/db/schema";
import { requireAdmin } from "@/lib/server/auth/require-admin";

const ABOUT_KEY = "about_markdown";
const updateSchema = z.object({ markdown: z.string() });

export const PUT = requireAdmin(async (_admin, req: NextRequest) => {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  await db
    .insert(siteContent)
    .values({ key: ABOUT_KEY, value: parsed.data.markdown, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: siteContent.key,
      set: { value: parsed.data.markdown, updatedAt: new Date() },
    });

  return NextResponse.json({ ok: true });
});
