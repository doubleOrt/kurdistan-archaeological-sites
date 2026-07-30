import {
  pgTable,
  text,
  integer,
  serial,
  boolean,
  doublePrecision,
  jsonb,
  timestamp,
  primaryKey,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ---------------------------------------------------------------------------
// SITES
// ---------------------------------------------------------------------------
// One row per archaeological site. Coordinates are flattened from the source
// GeoJSON's MultiPoint geometry into plain lat/lon floats since every site in
// practice is a single point.
//
// Chronology is stored as a *range* (year_start / year_end), not a single
// year, because most sites here are continuously-occupied tells/citadels
// rather than single-event constructions. A rock relief might have
// year_start === year_end (a point estimate); a tell might have
// year_start = -6000 and year_end = null (founded ~6000 BCE, still inhabited
// today / occupation end unknown). Negative = BCE, positive = CE — this is
// what makes period-filtering a simple range-overlap query instead of string
// parsing.
//
// age_est_label is the free-text human-readable version ("c. 6000 BCE",
// "Neolithic", "Sassanid period") shown in the UI. It is NOT used for
// filtering/sorting — that's what the year fields are for.
export const sites = pgTable("sites", {
  id: serial("id").primaryKey(),

  // Primary display name (kept denormalized on the site row for convenience
  // in lists/map popups, even though full name history lives in site_names).
  primaryName: text("primary_name").notNull(),

  // SQLite's `real` affinity is always an 8-byte IEEE float. Postgres' `real`
  // is only 4 bytes, so we use `doublePrecision` (8 bytes) to preserve the
  // same coordinate precision as before.
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),

  description: text("description").default(""),

  ageEstYearStart: integer("age_est_year_start"), // nullable: unknown
  ageEstYearEnd: integer("age_est_year_end"), // nullable: still in use / unknown end
  ageEstLabel: text("age_est_label").default(""), // human-readable free text

  // Carries over from the source GeoJSON for provenance/debugging only.
  // Never shown in the public UI. Was `text(..., { mode: "json" })` under
  // SQLite; Postgres has a native JSON type, so this becomes `jsonb`, which
  // Drizzle serializes/deserializes automatically just like before.
  importMeta: jsonb("import_meta").$type<Record<string, unknown> | null>(),

  // Was `integer(..., { mode: "timestamp_ms" })` under SQLite (epoch
  // milliseconds stored as an int, exposed as a JS Date). Postgres has a
  // native timestamp type; `precision: 3` keeps millisecond resolution and
  // `mode: "date"` keeps the same JS Date in/out behavior.
  createdAt: timestamp("created_at", { mode: "date", precision: 3 }).notNull(),
  updatedAt: timestamp("updated_at", { mode: "date", precision: 3 }).notNull(),
});

// ---------------------------------------------------------------------------
// SITE NAMES
// ---------------------------------------------------------------------------
// A site usually has more than one name (alternate transliterations, Kurdish
// vs Arabic vs historical names, etc). primaryName on `sites` is duplicated
// here as isPrimary=true for convenience, so the UI can always pull "all
// names" from one table without special-casing the primary one.
export const siteNames = pgTable("site_names", {
  id: serial("id").primaryKey(),
  siteId: integer("site_id")
    .notNull()
    .references(() => sites.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  // Was `integer(..., { mode: "boolean" })`; Postgres has a native boolean.
  isPrimary: boolean("is_primary").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
});

// ---------------------------------------------------------------------------
// TAGS (functional, not categorical — a site can have many)
// ---------------------------------------------------------------------------
export const tags = pgTable("tags", {
  id: serial("id").primaryKey(),
  label: text("label").notNull().unique(),
  slug: text("slug").notNull().unique(), // url-safe, used in filter query params
});

export const siteTags = pgTable(
  "site_tags",
  {
    siteId: integer("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    tagId: integer("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.siteId, t.tagId] }),
  })
);

// ---------------------------------------------------------------------------
// PERIODS (fixed reference table for filter UI; editable via admin if needed)
// ---------------------------------------------------------------------------
// A "period" is just a named year range. Filtering "show me Bronze Age sites"
// means: find sites whose [year_start, year_end] range OVERLAPS the period's
// [year_start, year_end] range. This correctly includes long-lived sites
// (e.g. Erbil Citadel) in every period they were occupied during, not just
// the period they were founded in.
export const periods = pgTable("periods", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  yearStart: integer("year_start").notNull(),
  yearEnd: integer("year_end").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

// ---------------------------------------------------------------------------
// IMAGES
// ---------------------------------------------------------------------------
export const images = pgTable("images", {
  id: serial("id").primaryKey(),
  siteId: integer("site_id")
    .notNull()
    .references(() => sites.id, { onDelete: "cascade" }),
  filename: text("filename").notNull(), // stored filename on disk, e.g. "ab12cd.jpg"
  originalFilename: text("original_filename"), // for reference/debugging
  caption: text("caption").default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { mode: "date", precision: 3 }).notNull(),
});

// ---------------------------------------------------------------------------
// ADMINS
// ---------------------------------------------------------------------------
export const admins = pgTable("admins", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { mode: "date", precision: 3 }).notNull(),
});

// ---------------------------------------------------------------------------
// SESSIONS
// ---------------------------------------------------------------------------
// Server-side session store backing the signed session cookie. Storing
// sessions in the DB (rather than purely relying on a signed cookie with no
// server record) means we can revoke a session immediately (e.g. "log out
// all devices") rather than waiting for cookie expiry.
export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(), // random token, also the cookie value
  adminId: integer("admin_id")
    .notNull()
    .references(() => admins.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { mode: "date", precision: 3 }).notNull(),
  createdAt: timestamp("created_at", { mode: "date", precision: 3 }).notNull(),
});

// ---------------------------------------------------------------------------
// CONTACT MESSAGES
// ---------------------------------------------------------------------------
export const contactMessages = pgTable("contact_messages", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at", { mode: "date", precision: 3 }).notNull(),
});

// ---------------------------------------------------------------------------
// SITE CONTENT (singleton-ish key/value table for the About page markdown)
// ---------------------------------------------------------------------------
export const siteContent = pgTable("site_content", {
  key: text("key").primaryKey(), // e.g. "about_markdown"
  value: text("value").notNull().default(""),
  updatedAt: timestamp("updated_at", { mode: "date", precision: 3 }).notNull(),
});

// ---------------------------------------------------------------------------
// Relations (for Drizzle's relational query API)
// ---------------------------------------------------------------------------
export const sitesRelations = relations(sites, ({ many }) => ({
  names: many(siteNames),
  images: many(images),
  siteTags: many(siteTags),
}));

export const siteNamesRelations = relations(siteNames, ({ one }) => ({
  site: one(sites, { fields: [siteNames.siteId], references: [sites.id] }),
}));

export const imagesRelations = relations(images, ({ one }) => ({
  site: one(sites, { fields: [images.siteId], references: [sites.id] }),
}));

export const siteTagsRelations = relations(siteTags, ({ one }) => ({
  site: one(sites, { fields: [siteTags.siteId], references: [sites.id] }),
  tag: one(tags, { fields: [siteTags.tagId], references: [tags.id] }),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  siteTags: many(siteTags),
}));