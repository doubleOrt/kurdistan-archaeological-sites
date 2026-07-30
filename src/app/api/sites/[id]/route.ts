import { NextRequest, NextResponse } from "next/server";
import { getSiteDetail } from "@/lib/server/sites-data";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idParam } = await params;
  const id = Number(idParam);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "Invalid site id" }, { status: 400 });
  }

  try {
    const site = await getSiteDetail(id);
    if (!site) {
      return NextResponse.json({ error: "Site not found" }, { status: 404 });
    }
    return NextResponse.json({ site });
  } catch (err) {
    console.error("GET /api/sites/[id] failed:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
