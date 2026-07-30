# Sites of Kurdistan

An interactive map of archaeological sites across Kurdistan, with an admin
panel for managing site data, images, tags, and content.

## Stack

- **Next.js (App Router) + React + TypeScript** — frontend and backend
  (API routes) in one app, deployed as a single Node process.
- **SQLite via Drizzle ORM** (`better-sqlite3`) — one file, `data/data.db`.
  No separate database server to run or maintain.
- **Leaflet + react-leaflet** — the map, with OpenTopoMap tiles (free, no
  API key) for the terrain/topographic look.
- **Tailwind CSS** — styling, archival/survey-map design system.
- **sharp** — resizes and compresses uploaded images to WebP on upload.
- **Hand-rolled session auth** — bcrypt password hashing, signed httpOnly
  session cookies, no third-party auth provider.

## First-time setup

```bash
npm install
npm run db:migrate          # creates data/data.db and all tables
npm run db:seed-periods     # seeds the fixed chronological periods list
npm run db:import data-source/sites.geojson --reset   # imports your site data
```

The `--reset` flag on the import script clears existing sites before
importing — useful for a first import, but leave it off if you ever need to
add more sites from a second file without wiping what's already there.

**This shipped copy of the project already has the database fully set
up** — migrated, seeded, and imported with all 913 sites from
`data-source/sites.geojson`, including a couple of manual corrections made
during testing (see "Known data cleanup remaining" below). You do **not**
need to run the commands above again. They're documented here for the day
you set this up on a fresh machine, or if `data/data.db` is ever lost and
needs rebuilding from scratch — in that situation, skip `--reset` only
matters if `data.db` already has sites in it; on a brand new empty
database it's harmless either way.

### Create your first admin account

**Do this before deploying anywhere public-facing.** The database ships
with zero admin accounts on purpose — credentials should never sit in a
chat transcript, a git commit, or a zip file.

```bash
ADMIN_USERNAME=yourusername ADMIN_PASSWORD=yourpassword npm run admin:create
```

Using environment variables (rather than passing the password as a bare
CLI argument) keeps it out of shell history and `ps` output. Password must
be at least 8 characters. Running this again with the same username updates
that account's password — handy for resets.

Once you have one admin account, you can add more from inside the admin
panel itself (Admin → Admins), so you won't need this script again unless
you get locked out.

## Running it

```bash
npm run dev      # development server, http://localhost:3000
npm run build    # production build
npm start        # run the production build
```

For a real deployment, run `npm run build` then `npm start` behind your own
reverse proxy (nginx, Caddy) on your VPS, with a process manager (pm2,
systemd, or similar) keeping `npm start` alive and restarting it on crash
or reboot.

## Project structure

```
src/
  app/
    page.tsx                    — public map homepage
    about/                      — merged About + Contact page
    admin/
      login/                    — admin login (NOT auth-gated)
      (protected)/              — everything else under /admin, auth-gated
        layout.tsx              — server-side auth check + redirect
        sites/, tags/, messages/, admins/, about/
    api/
      sites/, tags/, periods/   — public read endpoints
      contact/, content/        — public write (contact form) / read (about md)
      auth/                     — login, logout, session check
      admin/                    — all admin-only CRUD, requires session
    uploads/sites/[siteId]/[filename]/route.ts
                                 — serves uploaded images from disk
  lib/
    db/schema.ts                — Drizzle schema, the source of truth for the DB
    db/index.ts                 — DB connection singleton
    server/
      sites-data.ts             — shared site query logic (public + admin)
      images.ts                 — sharp-based resize/compress pipeline
      auth/                     — session creation, cookie handling, the
                                   requireAdmin() wrapper for protected routes
  components/
    map/, filters/, sidebar/    — public map UI
    admin/                      — admin panel UI
    about/                      — contact form
scripts/
  migrate.mjs                   — applies SQL migrations in drizzle/
  seed-periods.mjs              — seeds the periods reference table
  import-geojson.mjs            — one-time import from your source GeoJSON
  create-admin.mjs              — creates/resets an admin account
data-source/                    — your original GeoJSON, for reference/re-import
drizzle/                        — generated SQL migration files
data/                           — data.db lives here (gitignored)
uploads/sites/<id>/             — uploaded site images (gitignored)
```

## Data model notes

- **Names**: a site can have multiple names (`site_names` table). One is
  marked `isPrimary` and mirrored onto `sites.primary_name` for convenient
  list/map display.
- **Tags**: functional, many-to-many (`tags` + `site_tags`), not a single
  category column. A site can be `cave` + `rock-relief` simultaneously.
  Manage these under Admin → Tags — renaming a tag to match an existing
  one **merges** them (every site keeps its tag, the duplicate disappears).
- **Age estimates**: stored as a year *range*
  (`age_est_year_start`/`age_est_year_end`, negative = BCE, positive = CE),
  not a single point — because most sites here are long-occupied tells and
  citadels, not single-event constructions. `age_est_label` is the
  free-text human-readable version shown in the UI ("c. 6000 BCE",
  "Sassanid period"); it's display-only and never used for filtering.
  Period filtering works by checking whether a site's year range
  *overlaps* a period's year range — so a site spanning many periods shows
  up under all of them.
- **Periods**: a fixed reference table (`periods`), seeded once by
  `seed-periods.mjs`. Edit the list directly in that script and re-run it
  if you want to change period boundaries later.

## Known quirks / things to know

- **`better-sqlite3` is a native module.** If `npm install` ever fails to
  compile it on a fresh machine (rare — it ships prebuilt binaries for most
  common Node versions/platforms), try:
  `npm install better-sqlite3 --nodedir=/usr` (if Node headers are
  installed system-wide) or install `build-essential` and let it compile
  from source. This only comes up on unusual Node versions or minimal
  server images.
- **CSRF protection** relies on the session cookie's `SameSite=Lax`
  attribute rather than a separate CSRF token system. This is a deliberate,
  documented choice (see `src/lib/server/auth/require-admin.ts`) appropriate
  for a small admin tool with a handful of trusted users — not an
  oversight.
- **Tile provider**: OpenTopoMap is free and requires no API key, but runs
  on donated infrastructure with no uptime SLA. The tile URL is centralized
  in `src/lib/map-config.ts` — if it ever goes down, that's the one file to
  edit to switch to an alternative (Stadia Maps, Thunderforest, etc., both
  of which need a free-tier API key).
- **Images** are always re-encoded to WebP on upload (resized to max
  2000px on the long edge if larger) regardless of the original format —
  keeps storage compact and serving simple.

## Known data cleanup remaining

The source GeoJSON had a handful of `type` values that were really
sentence fragments or descriptive notes rather than clean tags — an
artifact of the original data entry, not the import script. Most
case/hyphen/word-order variants were normalized automatically or fixed
during development (e.g. `cuneiform findplace` / `findplace cuneiform`
were merged into one). A few are still worth a manual look under Admin →
Tags — anything that reads as a sentence or a hedge about identification
rather than a short label is a candidate for deletion (the sites
themselves are untouched either way; only the stray tag goes away). At
last check, these were the remaining candidates:

- `name certain but not certain if this sarqalah` — an identification note,
  not a tag; worth moving into that site's description instead, if useful
- `epipaleolithic to newer` / `very ancient to modern` — date-range notes
  that arguably belong in `age_est_label` rather than as tags
- `soran emirate location approximate` — a location-confidence note

None of these block anything — they just show up as odd-looking entries
in the tag filter list until cleaned up.
