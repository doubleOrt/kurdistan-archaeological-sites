import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server/auth/require-admin";
import { db } from "@/lib/db";
import { sites, images } from "@/lib/db/schema";
import { eq, max } from "drizzle-orm";
import { processAndSaveImage } from "@/lib/server/images";

const MAX_UPLOAD_SIZE_BYTES = 20 * 1024 * 1024; // 20MB raw upload cap, pre-compression
const ACCEPTED_MIME_PREFIXES = ["image/"];

export const POST = requireAdmin(
  async (_admin, req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const { id: idParam } = await params;
    const id = Number(idParam);
    if (!Number.isInteger(id)) {
      return NextResponse.json({ error: "Invalid site id" }, { status: 400 });
    }

    const siteRows = await db.select({ id: sites.id }).from(sites).where(eq(sites.id, id));
    if (siteRows.length === 0) {
      return NextResponse.json({ error: "Site not found" }, { status: 404 });
    }

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
    }

    const files = formData.getAll("images").filter((f): f is File => f instanceof File);
    if (files.length === 0) {
      return NextResponse.json({ error: "No images provided" }, { status: 400 });
    }

    const currentMax = (
      await db
        .select({ max: max(images.sortOrder) })
        .from(images)
        .where(eq(images.siteId, id))
    )[0]?.max;
    let nextSortOrder = (currentMax ?? -1) + 1;

    const created = [];

    for (const file of files) {
      if (!ACCEPTED_MIME_PREFIXES.some((p) => file.type.startsWith(p))) {
        continue; // skip non-image files silently rather than failing the whole batch
      }
      if (file.size > MAX_UPLOAD_SIZE_BYTES) {
        return NextResponse.json(
          { error: `"${file.name}" exceeds the 20MB upload limit` },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());

      let processed;
      try {
        processed = await processAndSaveImage(id, buffer);
      } catch (err) {
        console.error(`Failed to process image "${file.name}":`, err);
        continue; // skip files sharp can't decode rather than failing the batch
      }

      const result = await db
        .insert(images)
        .values({
          siteId: id,
          filename: processed.filename,
          originalFilename: file.name,
          caption: "",
          sortOrder: nextSortOrder,
          createdAt: new Date(),
        })
        .returning({ id: images.id });

      created.push({
        id: result[0].id,
        filename: processed.filename,
        sortOrder: nextSortOrder,
      });

      nextSortOrder++;
    }

    if (created.length === 0) {
      return NextResponse.json(
        { error: "No valid images were processed" },
        { status: 400 }
      );
    }

    return NextResponse.json({ images: created }, { status: 201 });
  }
);
