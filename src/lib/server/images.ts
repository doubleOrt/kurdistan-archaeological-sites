import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
  DeleteObjectsCommand,
} from "@aws-sdk/client-s3";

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
 * (already written to disk or S3 under the site's upload directory/prefix).
 *
 * We always re-encode to WebP regardless of input format — simplifies
 * serving (one MIME type to handle for all processed images) and gets the
 * compression benefit even for already-small PNGs/JPEGs.
 */
export async function processAndSaveImage(
  siteId: number,
  inputBuffer: Buffer
): Promise<{ filename: string; width: number; height: number }> {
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

  if (s3Client && S3_BUCKET) {
    const key = `sites/${siteId}/${filename}`;
    await s3Client.send(
      new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
        Body: outputBuffer,
        ContentType: "image/webp",
      })
    );
  } else {
    const dir = ensureSiteUploadDir(siteId);
    fs.writeFileSync(path.join(dir, filename), outputBuffer);
  }

  return {
    filename,
    width: outputMetadata.width ?? 0,
    height: outputMetadata.height ?? 0,
  };
}

export async function deleteImageFile(siteId: number, filename: string): Promise<void> {
  if (s3Client && S3_BUCKET) {
    const key = `sites/${siteId}/${filename}`;
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
      })
    );
  } else {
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
}

export async function deleteSiteUploadDir(siteId: number): Promise<void> {
  if (s3Client && S3_BUCKET) {
    const prefix = `sites/${siteId}/`;
    try {
      const listedObjects = await s3Client.send(
        new ListObjectsV2Command({
          Bucket: S3_BUCKET,
          Prefix: prefix,
        })
      );

      if (!listedObjects.Contents || listedObjects.Contents.length === 0) return;

      const deleteParams = {
        Bucket: S3_BUCKET,
        Delete: {
          Objects: listedObjects.Contents.map((obj) => ({ Key: obj.Key })),
        },
      };

      await s3Client.send(new DeleteObjectsCommand(deleteParams));
    } catch (err) {
      console.error(`S3 multi-object delete failed for site ${siteId}:`, err);
      throw err;
    }
  } else {
    const dir = path.join(UPLOADS_ROOT, String(siteId));
    const resolved = path.resolve(dir);
    const root = path.resolve(UPLOADS_ROOT);
    if (!resolved.startsWith(root + path.sep)) {
      throw new Error("Invalid site id");
    }
    fs.rmSync(resolved, { recursive: true, force: true });
  }
}

