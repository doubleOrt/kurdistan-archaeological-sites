// Seeds the `periods` table with the standard chronology we agreed on for
// Kurdistan/Zagros archaeology. Safe to re-run: clears and re-inserts, so
// edits to this list just require re-running the script.
//
// Year convention: negative = BCE, positive = CE (matches sites.age_est_year_*).
import { Pool } from "pg";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL environment variable is not set. Example: " +
      "postgres://user:password@localhost:5432/dbname",
  );
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const periods = [
  { label: "Lower/Middle Paleolithic", yearStart: -70000, yearEnd: -45000 },
  { label: "Upper Paleolithic", yearStart: -45000, yearEnd: -12000 },
  { label: "Epipaleolithic", yearStart: -12000, yearEnd: -10000 },
  { label: "Pre-Pottery Neolithic", yearStart: -10000, yearEnd: -7000 },
  { label: "Pottery Neolithic", yearStart: -7000, yearEnd: -6000 },
  { label: "Halaf period", yearStart: -6000, yearEnd: -5300 },
  { label: "Ubaid period", yearStart: -5300, yearEnd: -4300 },
  {
    label: "Chalcolithic (Uruk / Late Chalcolithic)",
    yearStart: -4300,
    yearEnd: -3100,
  },
  { label: "Early Bronze Age", yearStart: -3100, yearEnd: -2000 },
  { label: "Middle Bronze Age", yearStart: -2000, yearEnd: -1600 },
  { label: "Late Bronze Age", yearStart: -1600, yearEnd: -1200 },
  { label: "Iron Age I–II", yearStart: -1200, yearEnd: -900 },
  { label: "Neo-Assyrian period", yearStart: -900, yearEnd: -609 },
  { label: "Median / Achaemenid period", yearStart: -609, yearEnd: -330 },
  { label: "Hellenistic / Seleucid period", yearStart: -330, yearEnd: -141 },
  { label: "Parthian period", yearStart: -141, yearEnd: 224 },
  { label: "Sassanid period", yearStart: 224, yearEnd: 651 },
  { label: "Early Islamic period", yearStart: 651, yearEnd: 1258 },
  { label: "Middle Islamic period", yearStart: 1258, yearEnd: 1534 },
  { label: "Ottoman period", yearStart: 1534, yearEnd: 1918 },
  { label: "Modern", yearStart: 1918, yearEnd: 2026 },
];

const client = await pool.connect();

try {
  await client.query("BEGIN");

  await client.query("DELETE FROM periods;");

  const insertText =
    "INSERT INTO periods (label, year_start, year_end, sort_order) VALUES ($1, $2, $3, $4)";

  for (let i = 0; i < periods.length; i++) {
    const p = periods[i];
    await client.query(insertText, [p.label, p.yearStart, p.yearEnd, i]);
  }

  await client.query("COMMIT");
  console.log(`Seeded ${periods.length} periods.`);
} catch (err) {
  await client.query("ROLLBACK");
  throw err;
} finally {
  client.release();
  await pool.end();
}
