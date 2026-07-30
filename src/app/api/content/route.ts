import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { siteContent } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const ABOUT_KEY = "about_markdown";

export async function GET() {
  const row = (
    await db.select().from(siteContent).where(eq(siteContent.key, ABOUT_KEY))
  )[0];
  return NextResponse.json({ markdown: row?.value ?? "" });
}
