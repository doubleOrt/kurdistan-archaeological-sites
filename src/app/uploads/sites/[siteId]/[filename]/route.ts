import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";

// Serves uploaded images from the uploads directory on disk or AWS S3. Images live
// outside Next's `public/` folder deliberately — public/ is baked into the
// build at build time, but uploads happen at runtime via the admin panel,
// so they need to be read dynamically instead.
const UPLOADS_ROOT = process.env.UPLOADS_DIR ?? path.join(process.cwd(), "uploads", "sites");

const S3_BUCKET = process.env.AWS_S3_BUCKET;
const s3Client = S3_BUCKET
  ? new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
      },
    })
  : null;

const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ siteId: string; filename: string }> }
) {
  const { siteId, filename } = await params;

  const ext = path.extname(filename).toLowerCase();
  const mime = EXT_TO_MIME[ext] ?? "application/octet-stream";

  if (s3Client && S3_BUCKET) {
    try {
      const key = `sites/${siteId}/${filename}`;
      const response = await s3Client.send(
        new GetObjectCommand({
          Bucket: S3_BUCKET,
          Key: key,
        })
      );

      if (!response.Body) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }

      const fileBuffer = Buffer.from(await response.Body.transformToByteArray());

      return new NextResponse(fileBuffer, {
        headers: {
          "Content-Type": mime,
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    } catch (err: any) {
      if (err.name === "NoSuchKey") {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      console.error(`S3 get object failed for ${siteId}/${filename}:`, err);
      return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
  } else {
    const requestedPath = path.join(UPLOADS_ROOT, siteId, filename);
    const resolvedPath = path.resolve(requestedPath);
    const resolvedRoot = path.resolve(UPLOADS_ROOT);

    if (!resolvedPath.startsWith(resolvedRoot + path.sep)) {
      return NextResponse.json({ error: "Invalid path" }, { status: 400 });
    }

    if (!fs.existsSync(resolvedPath)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const fileBuffer = fs.readFileSync(resolvedPath);

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": mime,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }
}

