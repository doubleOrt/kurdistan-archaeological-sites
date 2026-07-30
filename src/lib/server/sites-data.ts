import { db } from "@/lib/db";
import { sites, siteNames, siteTags, tags, images } from "@/lib/db/schema";
import { eq, inArray, and, or, gte, lte, sql } from "drizzle-orm";

export type SiteListItem = {
  id: number;
  primaryName: string;
  latitude: number;
  longitude: number;
  ageEstYearStart: number | null;
  ageEstYearEnd: number | null;
  ageEstLabel: string;
  tagSlugs: string[];
};

export type SiteDetail = SiteListItem & {
  description: string;
  names: { id: number; name: string; isPrimary: boolean }[];
  tags: { id: number; label: string; slug: string }[];
  images: { id: number; filename: string; caption: string; sortOrder: number }[];
  createdAt: number;
  updatedAt: number;
};

/**
 * Fetches a lightweight list of sites for the map view, optionally filtered
 * by tag slugs and/or a year range. This is intentionally lean — no
 * description, no images, no full name list — since the map needs to push
 * potentially ~1000 markers to the client efficiently. Full detail is
 * fetched lazily per-site on click via getSiteDetail.
 *
 * Tag filtering is AND semantics: a site must have ALL selected tags, not
 * just one. (If you want OR semantics later, this is the line to change.)
 *
 * Period/year-range filtering uses overlap logic: a site matches if its
 * [ageEstYearStart, ageEstYearEnd] range overlaps the requested
 * [yearStart, yearEnd] range. Sites with null years are excluded from any
 * year-range filter (we don't know when they're from, so we can't claim
 * they match a specific period) but always included when no year filter
 * is applied.
 */
export async function listSites(opts?: {
  tagSlugs?: string[];
  yearStart?: number;
  yearEnd?: number;
}): Promise<SiteListItem[]> {
  const { tagSlugs, yearStart, yearEnd } = opts ?? {};

  let siteIdsMatchingTags: number[] | null = null;

  if (tagSlugs && tagSlugs.length > 0) {
    const tagRows = await db
      .select({ id: tags.id })
      .from(tags)
      .where(inArray(tags.slug, tagSlugs));
    const tagIds = tagRows.map((t) => t.id);

    if (tagIds.length === 0) {
      // Requested tags don't exist at all -> no possible matches.
      return [];
    }

    const rows = await db
      .select({ siteId: siteTags.siteId, tagId: siteTags.tagId })
      .from(siteTags)
      .where(inArray(siteTags.tagId, tagIds));

    // AND semantics: count distinct matched tags per site, keep sites
    // matching every requested tag.
    const countBySite = new Map<number, Set<number>>();
    for (const r of rows) {
      if (!countBySite.has(r.siteId)) countBySite.set(r.siteId, new Set());
      countBySite.get(r.siteId)!.add(r.tagId);
    }
    siteIdsMatchingTags = [...countBySite.entries()]
      .filter(([, tagSet]) => tagIds.every((id) => tagSet.has(id)))
      .map(([siteId]) => siteId);

    if (siteIdsMatchingTags.length === 0) return [];
  }

  const conditions = [];
  if (siteIdsMatchingTags) {
    conditions.push(inArray(sites.id, siteIdsMatchingTags));
  }
  if (yearStart !== undefined && yearEnd !== undefined) {
    // Overlap test: site.start <= filter.end AND site.end >= filter.start.
    // Both site year fields must be non-null to participate in this filter.
    conditions.push(
      and(
        sql`${sites.ageEstYearStart} IS NOT NULL`,
        sql`${sites.ageEstYearEnd} IS NOT NULL`,
        lte(sites.ageEstYearStart, yearEnd),
        gte(sites.ageEstYearEnd, yearStart)
      )
    );
  }

  const rows = await db
    .select({
      id: sites.id,
      primaryName: sites.primaryName,
      latitude: sites.latitude,
      longitude: sites.longitude,
      ageEstYearStart: sites.ageEstYearStart,
      ageEstYearEnd: sites.ageEstYearEnd,
      ageEstLabel: sites.ageEstLabel,
    })
    .from(sites)
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  if (rows.length === 0) return [];

  // Attach tag slugs per site in one extra query rather than N+1.
  const siteIds = rows.map((r) => r.id);
  const tagRows = await db
    .select({
      siteId: siteTags.siteId,
      slug: tags.slug,
    })
    .from(siteTags)
    .innerJoin(tags, eq(siteTags.tagId, tags.id))
    .where(inArray(siteTags.siteId, siteIds));

  const tagsBySite = new Map<number, string[]>();
  for (const t of tagRows) {
    if (!tagsBySite.has(t.siteId)) tagsBySite.set(t.siteId, []);
    tagsBySite.get(t.siteId)!.push(t.slug);
  }

  return rows.map((r) => ({
    ...r,
    ageEstLabel: r.ageEstLabel ?? "",
    tagSlugs: tagsBySite.get(r.id) ?? [],
  }));
}

export async function getSiteDetail(id: number): Promise<SiteDetail | null> {
  const siteRows = await db.select().from(sites).where(eq(sites.id, id));
  const site = siteRows[0];
  if (!site) return null;

  const nameRows = await db
    .select()
    .from(siteNames)
    .where(eq(siteNames.siteId, id))
    .orderBy(siteNames.sortOrder);

  const tagRows = await db
    .select({ id: tags.id, label: tags.label, slug: tags.slug })
    .from(siteTags)
    .innerJoin(tags, eq(siteTags.tagId, tags.id))
    .where(eq(siteTags.siteId, id));

  const imageRows = await db
    .select()
    .from(images)
    .where(eq(images.siteId, id))
    .orderBy(images.sortOrder);

  return {
    id: site.id,
    primaryName: site.primaryName,
    latitude: site.latitude,
    longitude: site.longitude,
    description: site.description ?? "",
    ageEstYearStart: site.ageEstYearStart,
    ageEstYearEnd: site.ageEstYearEnd,
    ageEstLabel: site.ageEstLabel ?? "",
    names: nameRows.map((n) => ({ id: n.id, name: n.name, isPrimary: n.isPrimary })),
    tags: tagRows,
    tagSlugs: tagRows.map((t) => t.slug),
    images: imageRows.map((img) => ({
      id: img.id,
      filename: img.filename,
      caption: img.caption ?? "",
      sortOrder: img.sortOrder,
    })),
    createdAt: site.createdAt.getTime(),
    updatedAt: site.updatedAt.getTime(),
  };
}
