import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { contactMessages } from "@/lib/db/schema";

const contactSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  message: z.string().min(1, "Message cannot be empty").max(5000),
});

// Deliberately does NOT send an email anywhere — per spec, submissions are
// just recorded in the DB and reviewed via the admin panel.
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  await db.insert(contactMessages).values({
    email: parsed.data.email,
    message: parsed.data.message,
    isRead: false,
    createdAt: new Date(),
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
