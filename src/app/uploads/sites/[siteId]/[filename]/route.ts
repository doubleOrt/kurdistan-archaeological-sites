import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

// Serves uploaded images from the uploads directory on disk. Images live
// outside Next's `public/` folder deliberately — public/ is baked into the
// build at build time, but uploads happen at runtime via the admin panel,
// so they need to be read from disk dynamically instead.
//
// Path traversal is blocked by resolving the final path and checking it's
// still inside the uploads root before serving anything.
// NOTE: this triggers a Turbopack "unexpected file in NFT list" build
// warning because process.cwd() is dynamic and the Node File Trace step
// can't statically resolve it, so it conservatively traces the whole
// project. That only matters for serverless/edge deployments with strict
// bundle-size limits — this app deploys as a plain `node` server process
// (see README), where NFT output isn't used at all. Safe to ignore.
const UPLOADS_ROOT = process.env.UPLOADS_DIR ?? path.join(process.cwd(), "uploads", "sites");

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

  const requestedPath = path.join(UPLOADS_ROOT, siteId, filename);
  const resolvedPath = path.resolve(requestedPath);
  const resolvedRoot = path.resolve(UPLOADS_ROOT);

  if (!resolvedPath.startsWith(resolvedRoot + path.sep)) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  if (!fs.existsSync(resolvedPath)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ext = path.extname(resolvedPath).toLowerCase();
  const mime = EXT_TO_MIME[ext] ?? "application/octet-stream";

  const fileBuffer = fs.readFileSync(resolvedPath);

  return new NextResponse(fileBuffer, {
    headers: {
      "Content-Type": mime,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
