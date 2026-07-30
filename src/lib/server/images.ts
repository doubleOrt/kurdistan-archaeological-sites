import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

// Max dimensions for stored images. 2000px on the long edge is plenty for
// a sidebar thumbnail and a fullscreen carousel view on any realistic
// screen, while keeping file sizes well-bounded across ~1000 sites with
// multiple photos each. Images smaller than this are left at their
// original size (never upscaled).
const MAX_DIMENSION = 2000;

// WebP at this quality is a good size/quality tradeoff for photographs —
// substantially smaller than JPEG at equivalent visual quality.
const WEBP_QUALITY = 82;

const UPLOADS_ROOT = process.env.UPLOADS_DIR ?? path.join(process.cwd(), "uploads", "sites");

export function ensureSiteUploadDir(siteId: number): string {
  const dir = path.join(UPLOADS_ROOT, String(siteId));
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function randomFilename(ext: string): string {
  return `${crypto.randomBytes(8).toString("hex")}${ext}`;
}

/**
 * Processes an uploaded image buffer: resizes (if needed) and re-encodes
 * as WebP for consistent, compact storage. Returns the generated filename
 * (already written to disk under the site's upload directory).
 *
 * We always re-encode to WebP regardless of input format — simplifies
 * serving (one MIME type to handle for all processed images) and gets the
 * compression benefit even for already-small PNGs/JPEGs.
 */
export async function processAndSaveImage(
  siteId: number,
  inputBuffer: Buffer
): Promise<{ filename: string; width: number; height: number }> {
  const dir = ensureSiteUploadDir(siteId);

  const image = sharp(inputBuffer).rotate(); // .rotate() with no args auto-orients via EXIF

  const metadata = await image.metadata();
  const needsResize =
    (metadata.width ?? 0) > MAX_DIMENSION || (metadata.height ?? 0) > MAX_DIMENSION;

  const pipeline = needsResize
    ? image.resize({
        width: MAX_DIMENSION,
        height: MAX_DIMENSION,
        fit: "inside",
        withoutEnlargement: true,
      })
    : image;

  const outputBuffer = await pipeline.webp({ quality: WEBP_QUALITY }).toBuffer();
  const outputMetadata = await sharp(outputBuffer).metadata();

  const filename = randomFilename(".webp");
  fs.writeFileSync(path.join(dir, filename), outputBuffer);

  return {
    filename,
    width: outputMetadata.width ?? 0,
    height: outputMetadata.height ?? 0,
  };
}

export function deleteImageFile(siteId: number, filename: string): void {
  const filePath = path.join(UPLOADS_ROOT, String(siteId), filename);
  // Guard against path traversal via a malicious filename before deleting.
  const resolved = path.resolve(filePath);
  const root = path.resolve(UPLOADS_ROOT);
  if (!resolved.startsWith(root + path.sep)) {
    throw new Error("Invalid filename");
  }
  fs.rmSync(resolved, { force: true });

  // If that was the last image for this site, remove the now-empty
  // per-site directory too, rather than leaving an empty folder behind.
  const siteDir = path.dirname(resolved);
  try {
    if (fs.readdirSync(siteDir).length === 0) {
      fs.rmdirSync(siteDir);
    }
  } catch {
    // Non-critical housekeeping — ignore if the dir doesn't exist or isn't empty.
  }
}

export function deleteSiteUploadDir(siteId: number): void {
  const dir = path.join(UPLOADS_ROOT, String(siteId));
  const resolved = path.resolve(dir);
  const root = path.resolve(UPLOADS_ROOT);
  if (!resolved.startsWith(root + path.sep)) {
    throw new Error("Invalid site id");
  }
  fs.rmSync(resolved, { recursive: true, force: true });
}
