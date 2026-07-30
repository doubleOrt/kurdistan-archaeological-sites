// Imports sites from a source GeoJSON file (FeatureCollection of MultiPoint
// features) into the `sites` + `site_names` tables.
//
// Usage:
//   node scripts/import-geojson.mjs path/to/sites.geojson
//
// Behavior:
//   - Flattens MultiPoint -> single lat/lon. Warns (does not fail) if a
//     feature has more than one coordinate pair, since that may indicate
//     two distinct sites that got merged upstream.
//   - `name` (string) becomes one row in site_names, marked isPrimary.
//   - `type` is currently always null in the source data, so no tags are
//     created at import time — tagging happens later via the admin panel.
//     If a feature DOES have a non-null `type`, it's recorded as a tag
//     (comma/slash/semicolon-split, in case a single feature was tagged
//     with multiple types as a string).
//   - `age_est` (integer or null) is mapped to BOTH age_est_year_start and
//     age_est_year_end as a point estimate (start === end), since the
//     source data has no concept of a range yet. age_est_label is left
//     blank for you to fill in later with the human-readable version.
//   - qc_id, layer, and path are preserved in import_meta (JSON) for
//     traceability back to the source shapefile, but are never shown in
//     the public UI.
//   - Safe to re-run on a fresh DB; does NOT de-duplicate against existing
//     rows, so don't run twice against the same DB without clearing sites
//     first (see --reset flag).

import { Pool } from "pg";
import fs from "node:fs";

const args = process.argv.slice(2);
const reset = args.includes("--reset");
const filePath = args.find((a) => !a.startsWith("--"));

if (!filePath) {
  console.error(
    "Usage: node scripts/import-geojson.mjs path/to/sites.geojson [--reset]",
  );
  process.exit(1);
}

if (!fs.existsSync(filePath)) {
  console.error(`File not found: ${filePath}`);
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL environment variable is not set. Example: " +
      "postgres://user:password@localhost:5432/dbname",
  );
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const raw = fs.readFileSync(filePath, "utf-8");
const geojson = JSON.parse(raw);

if (geojson.type !== "FeatureCollection" || !Array.isArray(geojson.features)) {
  console.error(
    "Expected a GeoJSON FeatureCollection with a `features` array.",
  );
  process.exit(1);
}

const toSlug = (label) =>
  label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

// Normalize by slug so case/hyphen variants ("Fortification" vs
// "fortification", "ancient place" vs "ancient-place") collapse into one tag
// instead of creating near-duplicates. The first-seen casing wins as the
// display label.
async function findOrCreateTag(client, rawLabel) {
  const trimmed = rawLabel.trim();
  const slug = toSlug(trimmed);
  if (!slug) return null;

  const existing = await client.query("SELECT id FROM tags WHERE slug = $1", [
    slug,
  ]);
  if (existing.rows.length > 0) return existing.rows[0].id;

  // Use a cleaned-up display label: lowercase, since that's the dominant
  // convention in the source data (only a couple of rows used a capital
  // letter, almost certainly inconsistent manual entry rather than
  // intentional).
  const displayLabel = trimmed.toLowerCase();
  const inserted = await client.query(
    "INSERT INTO tags (label, slug) VALUES ($1, $2) RETURNING id",
    [displayLabel, slug],
  );
  return inserted.rows[0].id;
}

let imported = 0;
let skipped = 0;
const multiPointWarnings = [];
const missingNameWarnings = [];

const client = await pool.connect();

try {
  await client.query("BEGIN");

  if (reset) {
    console.log(
      "Resetting sites, site_names, site_tags, images, tags before import...",
    );
    await client.query(`
      DELETE FROM images;
      DELETE FROM site_tags;
      DELETE FROM site_names;
      DELETE FROM sites;
    `);
  }

  const now = new Date();

  for (const feature of geojson.features) {
    const props = feature.properties ?? {};
    const geom = feature.geometry;

    if (
      !geom ||
      geom.type !== "MultiPoint" ||
      !Array.isArray(geom.coordinates) ||
      geom.coordinates.length === 0
    ) {
      skipped++;
      continue;
    }

    if (geom.coordinates.length > 1) {
      multiPointWarnings.push({
        qc_id: props.qc_id,
        name: props.name,
        points: geom.coordinates.length,
      });
    }

    const [lon, lat] = geom.coordinates[0];

    const name = (props.name ?? "").replace(/\s+/g, " ").trim();
    if (!name) {
      missingNameWarnings.push(props.qc_id);
    }

    // age_est is currently a bare integer or null in the source data.
    // Treated as a point estimate: start === end.
    const ageEstYear = typeof props.age_est === "number" ? props.age_est : null;

    const importMeta = JSON.stringify({
      qc_id: props.qc_id ?? null,
      layer: props.layer ?? null,
      source_path: props.path ?? null,
    });

    const siteResult = await client.query(
      `INSERT INTO sites
        (primary_name, latitude, longitude, description, age_est_year_start, age_est_year_end, age_est_label, import_meta, created_at, updated_at)
       VALUES
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9)
       RETURNING id`,
      [
        name || "(unnamed site)",
        lat,
        lon,
        "",
        ageEstYear,
        ageEstYear,
        "",
        importMeta,
        now,
      ],
    );

    const siteId = siteResult.rows[0].id;

    if (name) {
      await client.query(
        "INSERT INTO site_names (site_id, name, is_primary, sort_order) VALUES ($1, $2, true, 0)",
        [siteId, name],
      );
    }

    // type is null for nearly all current rows, but handle the case where
    // it's a populated string, possibly multi-valued.
    const rawType = props.type;
    if (typeof rawType === "string" && rawType.trim()) {
      const labels = rawType
        .split(/[,/;]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      for (const label of labels) {
        const tagId = await findOrCreateTag(client, label);
        if (tagId) {
          await client.query(
            "INSERT INTO site_tags (site_id, tag_id) VALUES ($1, $2) ON CONFLICT (site_id, tag_id) DO NOTHING",
            [siteId, tagId],
          );
        }
      }
    }

    imported++;
  }

  await client.query("COMMIT");
} catch (err) {
  await client.query("ROLLBACK");
  throw err;
} finally {
  client.release();
  await pool.end();
}

console.log(`\nImport complete.`);
console.log(`  Imported: ${imported}`);
console.log(`  Skipped (invalid/missing geometry): ${skipped}`);

if (missingNameWarnings.length > 0) {
  console.log(
    `\n⚠ ${missingNameWarnings.length} feature(s) had no name (qc_id: ${missingNameWarnings
      .slice(0, 20)
      .join(", ")}${missingNameWarnings.length > 20 ? ", ..." : ""})`,
  );
}

if (multiPointWarnings.length > 0) {
  console.log(
    `\n⚠ ${multiPointWarnings.length} feature(s) had MORE THAN ONE point in their MultiPoint geometry.`,
  );
  console.log(
    `  Only the first coordinate was used for each. Review these — they may be merged sites:`,
  );
  for (const w of multiPointWarnings.slice(0, 20)) {
    console.log(`    qc_id=${w.qc_id} name="${w.name}" points=${w.points}`);
  }
  if (multiPointWarnings.length > 20) {
    console.log(`    ...and ${multiPointWarnings.length - 20} more`);
  }
}
