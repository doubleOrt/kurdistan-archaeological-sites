import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server/auth/require-admin";
import { db } from "@/lib/db";
import { admins } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export const DELETE = requireAdmin(
  async (currentAdmin, _req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const { id: idParam } = await params;
    const id = Number(idParam);
    if (!Number.isInteger(id)) {
      return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    }

    if (id === currentAdmin.id) {
      return NextResponse.json(
        { error: "You can't delete your own account while logged in as it" },
        { status: 400 }
      );
    }

    const allAdmins = await db.select({ id: admins.id }).from(admins);
    if (allAdmins.length <= 1) {
      return NextResponse.json(
        { error: "Can't delete the last remaining admin account" },
        { status: 400 }
      );
    }

    const existing = allAdmins.find((a) => a.id === id);
    if (!existing) {
      return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    }

    await db.delete(admins).where(eq(admins.id, id));

    return NextResponse.json({ ok: true });
  }
);
