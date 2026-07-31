import Link from "next/link";
import { marked } from "marked";
import DOMPurify from "isomorphic-dompurify";
import { db } from "@/lib/db";
import { siteContent } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import ContactForm from "@/components/about/contact-form";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About & Contact — Sites of Kurdistan",
};

const ABOUT_KEY = "about_markdown";

export default async function AboutPage() {
  const row = (
    await db.select().from(siteContent).where(eq(siteContent.key, ABOUT_KEY))
  )[0];
  const rawMarkdown = row?.value ?? "";

  const html = rawMarkdown ? DOMPurify.sanitize(await marked.parse(rawMarkdown)) : "";

  return (
    <div className="min-h-screen bg-white text-ink px-6 py-12">
      <div className="max-w-xl mx-auto">
        <Link
          href="/"
          className="font-mono text-xs uppercase tracking-widest text-black hover:text-sienna"
        >
          ← Back to map
        </Link>

        <h1 className="font-display text-3xl mt-6 mb-6">About &amp; Contact</h1>

        {html ? (
          <div
            className="prose-archival mb-12"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <p className="font-body text-black italic mb-12">
            No about content has been added yet.
          </p>
        )}

        <hr className="border-black/30 mb-8" />

        <h2 className="font-display text-xl mb-3">Get in touch</h2>
        <p className="font-body text-sm text-black mb-5">
          Send a message — it will be reviewed but won&apos;t generate an automatic reply.
        </p>
        <ContactForm />
      </div>
    </div>
  );
}
