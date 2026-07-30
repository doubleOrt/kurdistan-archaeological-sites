import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/server/auth/require-admin";
import { db } from "@/lib/db";
import { tags, siteTags } from "@/lib/db/schema";
import { eq, and, ne } from "drizzle-orm";

function parseId(idParam: string): number | null {
  const id = Number(idParam);
  return Number.isInteger(id) ? id : null;
}

const renameSchema = z.object({
  label: z.string().min(1),
});

// PATCH renames a tag. If the new label's slug collides with an existing
// DIFFERENT tag, this merges the two: every site tagged with the old tag
// gets re-tagged with the target tag, and the old tag row is removed. This
// is the operation that makes cleaning up near-duplicate tags (a real
// issue in the source data — "Fortification" vs "fortification" style
// variants) a one-step action instead of manual per-site re-tagging.
export const PATCH = requireAdmin(
  async (_admin, req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const { id: idParam } = await params;
    const id = parseId(idParam);
    if (id === null) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

    const existing = (await db.select().from(tags).where(eq(tags.id, id)))[0];
    if (!existing) return NextResponse.json({ error: "Tag not found" }, { status: 404 });

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const parsed = renameSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Label is required" }, { status: 400 });
    }

    const newLabel = parsed.data.label.trim().toLowerCase();
    const newSlug = newLabel.replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    if (!newSlug) {
      return NextResponse.json({ error: "Label must contain at least one alphanumeric character" }, { status: 400 });
    }

    const collision = (
      await db
        .select()
        .from(tags)
        .where(and(eq(tags.slug, newSlug), ne(tags.id, id)))
    )[0];

    if (collision) {
      // Merge: move every site_tags row from `id` to `collision.id`,
      // ignoring rows that would duplicate an existing assignment, then
      // delete the now-empty old tag.
      const oldAssignments = await db
        .select({ siteId: siteTags.siteId })
        .from(siteTags)
        .where(eq(siteTags.tagId, id));

      for (const { siteId } of oldAssignments) {
        await db
          .insert(siteTags)
          .values({ siteId, tagId: collision.id })
          .onConflictDoNothing();
      }

      await db.delete(tags).where(eq(tags.id, id)); // cascades site_tags for old id

      return NextResponse.json({
        merged: true,
        survivingTag: { id: collision.id, label: collision.label, slug: collision.slug },
      });
    }

    await db.update(tags).set({ label: newLabel, slug: newSlug }).where(eq(tags.id, id));

    return NextResponse.json({ merged: false, tag: { id, label: newLabel, slug: newSlug } });
  }
);

// DELETE removes a tag entirely (and its site_tags assignments via
// cascade), WITHOUT deleting the sites themselves. Use for genuinely junk
// tags (e.g. ones that turned out to be stray sentence fragments from a
// messy source import) rather than ones that should be merged into
// something else.
export const DELETE = requireAdmin(
  async (_admin, _req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const { id: idParam } = await params;
    const id = parseId(idParam);
    if (id === null) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

    const existing = (await db.select({ id: tags.id }).from(tags).where(eq(tags.id, id)))[0];
    if (!existing) return NextResponse.json({ error: "Tag not found" }, { status: 404 });

    await db.delete(tags).where(eq(tags.id, id));

    return NextResponse.json({ ok: true });
  }
);
