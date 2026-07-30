import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server/auth/require-admin";
import { db } from "@/lib/db";
import { tags, siteTags } from "@/lib/db/schema";
import { sql } from "drizzle-orm";

export const GET = requireAdmin(async () => {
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
});
