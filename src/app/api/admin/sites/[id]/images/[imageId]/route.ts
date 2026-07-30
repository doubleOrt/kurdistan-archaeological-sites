import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/server/auth/require-admin";
import { db } from "@/lib/db";
import { images } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { deleteImageFile } from "@/lib/server/images";

function parseIds(siteIdParam: string, imageIdParam: string) {
  const siteId = Number(siteIdParam);
  const imageId = Number(imageIdParam);
  if (!Number.isInteger(siteId) || !Number.isInteger(imageId)) return null;
  return { siteId, imageId };
}

const updateImageSchema = z.object({
  caption: z.string().optional(),
  sortOrder: z.number().int().optional(),
});

export const PATCH = requireAdmin(
  async (
    _admin,
    req: NextRequest,
    { params }: { params: Promise<{ id: string; imageId: string }> }
  ) => {
    const { id: siteIdParam, imageId: imageIdParam } = await params;
    const ids = parseIds(siteIdParam, imageIdParam);
    if (!ids) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const parsed = updateImageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const result = await db
      .update(images)
      .set(parsed.data)
      .where(and(eq(images.id, ids.imageId), eq(images.siteId, ids.siteId)));

    if (result.rowCount === 0) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  }
);

export const DELETE = requireAdmin(
  async (
    _admin,
    _req: NextRequest,
    { params }: { params: Promise<{ id: string; imageId: string }> }
  ) => {
    const { id: siteIdParam, imageId: imageIdParam } = await params;
    const ids = parseIds(siteIdParam, imageIdParam);
    if (!ids) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

    const rows = await db
      .select()
      .from(images)
      .where(and(eq(images.id, ids.imageId), eq(images.siteId, ids.siteId)));

    const imageRow = rows[0];
    if (!imageRow) return NextResponse.json({ error: "Image not found" }, { status: 404 });

    await db.delete(images).where(eq(images.id, ids.imageId));

    try {
      await deleteImageFile(ids.siteId, imageRow.filename);
    } catch (err) {
      console.error(`Failed to delete image file ${imageRow.filename}:`, err);
    }

    return NextResponse.json({ ok: true });
  }
);
