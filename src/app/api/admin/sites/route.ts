import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/server/auth/require-admin";
import { db } from "@/lib/db";
import { sites, siteNames } from "@/lib/db/schema";
import { desc } from "drizzle-orm";

// GET /api/admin/sites — lightweight list for the admin table (no images,
// no full name history — just enough to render a manageable list/search).
export const GET = requireAdmin(async () => {
  const rows = await db
    .select({
      id: sites.id,
      primaryName: sites.primaryName,
      latitude: sites.latitude,
      longitude: sites.longitude,
      ageEstYearStart: sites.ageEstYearStart,
      ageEstYearEnd: sites.ageEstYearEnd,
      ageEstLabel: sites.ageEstLabel,
      updatedAt: sites.updatedAt,
    })
    .from(sites)
    .orderBy(desc(sites.updatedAt));

  return NextResponse.json({ sites: rows });
});

const createSiteSchema = z.object({
  primaryName: z.string().min(1, "Name is required"),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  description: z.string().optional().default(""),
  ageEstYearStart: z.number().int().nullable().optional(),
  ageEstYearEnd: z.number().int().nullable().optional(),
  ageEstLabel: z.string().optional().default(""),
});

export const POST = requireAdmin(async (_admin, req: NextRequest) => {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = createSiteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const now = new Date();

  const result = await db
    .insert(sites)
    .values({
      primaryName: data.primaryName,
      latitude: data.latitude,
      longitude: data.longitude,
      description: data.description,
      ageEstYearStart: data.ageEstYearStart ?? null,
      ageEstYearEnd: data.ageEstYearEnd ?? null,
      ageEstLabel: data.ageEstLabel,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: sites.id });

  const siteId = result[0].id;

  await db.insert(siteNames).values({
    siteId,
    name: data.primaryName,
    isPrimary: true,
    sortOrder: 0,
  });

  return NextResponse.json({ id: siteId }, { status: 201 });
});
