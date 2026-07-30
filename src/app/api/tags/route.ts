import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { tags, siteTags } from "@/lib/db/schema";
import { sql } from "drizzle-orm";

// Returns all tags along with a count of how many sites use each — lets
// the filter UI show "(134)" next to a tag, and lets us grey out/hide
// tags with zero sites if that ever happens after admin edits.
export async function GET() {
  try {
    const rows = await db
      .select({
        id: tags.id,
        label: tags.label,
        slug: tags.slug,
        siteCount: sql<number>`count(${siteTags.siteId})`,
      })
      .from(tags)
      .leftJoin(siteTags, sql`${siteTags.tagId} = ${tags.id}`)
      .groupBy(tags.id)
      .orderBy(tags.label);

    return NextResponse.json({ tags: rows });
  } catch (err) {
    console.error("GET /api/tags failed:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
