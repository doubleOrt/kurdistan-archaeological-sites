import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/server/auth/require-admin";
import { getSiteDetail } from "@/lib/server/sites-data";
import { db } from "@/lib/db";
import { sites, siteNames, siteTags, tags, images } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { deleteSiteUploadDir } from "@/lib/server/images";

function parseId(idParam: string): number | null {
  const id = Number(idParam);
  return Number.isInteger(id) ? id : null;
}

export const GET = requireAdmin(
  async (_admin, _req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const { id: idParam } = await params;
    const id = parseId(idParam);
    if (id === null) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

    const site = await getSiteDetail(id);
    if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ site });
  }
);

const updateSiteSchema = z.object({
  primaryName: z.string().min(1).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  description: z.string().optional(),
  ageEstYearStart: z.number().int().nullable().optional(),
  ageEstYearEnd: z.number().int().nullable().optional(),
  ageEstLabel: z.string().optional(),
  // Full replace of names list. Each entry: { name, isPrimary }.
  names: z
    .array(z.object({ name: z.string().min(1), isPrimary: z.boolean() }))
    .min(1)
    .optional(),
  // Full replace of tags, by label (created if they don't exist yet).
  tagLabels: z.array(z.string().min(1)).optional(),
});

export const PUT = requireAdmin(
  async (_admin, req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const { id: idParam } = await params;
    const id = parseId(idParam);
    if (id === null) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

    const existing = await db.select({ id: sites.id }).from(sites).where(eq(sites.id, id));
    if (existing.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const parsed = updateSiteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const updateFields: Partial<typeof sites.$inferInsert> = { updatedAt: new Date() };
    if (data.primaryName !== undefined) updateFields.primaryName = data.primaryName;
    if (data.latitude !== undefined) updateFields.latitude = data.latitude;
    if (data.longitude !== undefined) updateFields.longitude = data.longitude;
    if (data.description !== undefined) updateFields.description = data.description;
    if (data.ageEstYearStart !== undefined) updateFields.ageEstYearStart = data.ageEstYearStart;
    if (data.ageEstYearEnd !== undefined) updateFields.ageEstYearEnd = data.ageEstYearEnd;
    if (data.ageEstLabel !== undefined) updateFields.ageEstLabel = data.ageEstLabel;

    await db.update(sites).set(updateFields).where(eq(sites.id, id));

    if (data.names) {
      await db.delete(siteNames).where(eq(siteNames.siteId, id));
      await db.insert(siteNames).values(
        data.names.map((n, i) => ({
          siteId: id,
          name: n.name,
          isPrimary: n.isPrimary,
          sortOrder: i,
        }))
      );
    }

    if (data.tagLabels) {
      await db.delete(siteTags).where(eq(siteTags.siteId, id));

      for (const rawLabel of data.tagLabels) {
        const label = rawLabel.trim().toLowerCase();
        if (!label) continue;
        const slug = label.replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        if (!slug) continue;

        let tagRow = (await db.select().from(tags).where(eq(tags.slug, slug)))[0];
        if (!tagRow) {
          const result = await db
            .insert(tags)
            .values({ label, slug })
            .returning({ id: tags.id });
          tagRow = { id: result[0].id, label, slug };
        }

        await db
          .insert(siteTags)
          .values({ siteId: id, tagId: tagRow.id })
          .onConflictDoNothing();
      }
    }

    const updated = await getSiteDetail(id);
    return NextResponse.json({ site: updated });
  }
);

export const DELETE = requireAdmin(
  async (_admin, _req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const { id: idParam } = await params;
    const id = parseId(idParam);
    if (id === null) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

    const existing = await db.select({ id: sites.id }).from(sites).where(eq(sites.id, id));
    if (existing.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Cascade deletes (site_names, site_tags, images rows) are handled by
    // the DB's ON DELETE CASCADE foreign keys. We still need to clean up
    // the actual image FILES on disk, since SQLite cascade only removes
    // the rows, not the files they reference.
    const imageRows = await db.select().from(images).where(eq(images.siteId, id));
    if (imageRows.length > 0) {
      try {
        await deleteSiteUploadDir(id);
      } catch (err) {
        console.error(`Failed to delete upload dir for site ${id}:`, err);
      }
    }

    await db.delete(sites).where(eq(sites.id, id));

    return NextResponse.json({ ok: true });
  }
);
