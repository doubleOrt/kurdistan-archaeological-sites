import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server/auth/require-admin";
import { db } from "@/lib/db";
import { contactMessages } from "@/lib/db/schema";
import { desc } from "drizzle-orm";

export const GET = requireAdmin(async () => {
  const rows = await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt));
  return NextResponse.json({ messages: rows });
});
