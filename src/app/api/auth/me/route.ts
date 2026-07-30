import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/server/auth/cookies";

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ admin: null }, { status: 200 });
  }
  return NextResponse.json({ admin });
}
