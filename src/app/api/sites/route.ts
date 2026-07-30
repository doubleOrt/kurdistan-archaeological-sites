import { NextRequest, NextResponse } from "next/server";
import { listSites } from "@/lib/server/sites-data";

// GET /api/sites?tags=cave,rock-relief&yearStart=-3300&yearEnd=-1200
//
// `tags` is a comma-separated list of tag slugs, AND semantics (a site
// must have every listed tag, not just one).
// `yearStart`/`yearEnd` define an inclusive year range (negative = BCE);
// a site matches if its own range overlaps this one. Both must be
// provided together for the year filter to apply.
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const tagsParam = searchParams.get("tags");
  const tagSlugs = tagsParam
    ? tagsParam.split(",").map((s) => s.trim()).filter(Boolean)
    : undefined;

  const yearStartParam = searchParams.get("yearStart");
  const yearEndParam = searchParams.get("yearEnd");
  const yearStart = yearStartParam !== null ? Number(yearStartParam) : undefined;
  const yearEnd = yearEndParam !== null ? Number(yearEndParam) : undefined;

  if (
    (yearStartParam !== null && Number.isNaN(yearStart)) ||
    (yearEndParam !== null && Number.isNaN(yearEnd))
  ) {
    return NextResponse.json({ error: "Invalid year range" }, { status: 400 });
  }

  try {
    const siteList = await listSites({ tagSlugs, yearStart, yearEnd });
    return NextResponse.json({ sites: siteList });
  } catch (err) {
    console.error("GET /api/sites failed:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
