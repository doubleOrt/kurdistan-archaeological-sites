import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { periods } from "@/lib/db/schema";
import { asc } from "drizzle-orm";

export async function GET() {
  try {
    const rows = await db.select().from(periods).orderBy(asc(periods.sortOrder));
    return NextResponse.json({ periods: rows });
  } catch (err) {
    console.error("GET /api/periods failed:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
