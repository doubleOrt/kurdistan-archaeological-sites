"use client";

import { useEffect, useState } from "react";

export default function AdminAboutPage() {
  const [markdown, setMarkdown] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/content")
      .then((r) => r.json())
      .then((d) => setMarkdown(d.markdown ?? ""))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    const res = await fetch("/api/admin/content", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markdown }),
    });
    setSaving(false);
    if (res.ok) setSaved(true);
  }

  return (
    <div className="p-8 max-w-2xl">
      <h1 className="font-display text-2xl mb-2">About page</h1>
      <p className="font-mono text-xs text-paper/50 mb-6">
        Plain markdown. This is rendered on the public /about page.
      </p>

      {loading ? (
        <p className="font-mono text-sm text-paper/50">Loading…</p>
      ) : (
        <>
          <textarea
            value={markdown}
            onChange={(e) => {
              setMarkdown(e.target.value);
              setSaved(false);
            }}
            rows={20}
            className="w-full bg-deep-ink-panel border border-paper/20 rounded-sm px-3 py-2 text-paper font-mono text-sm focus:outline-none focus:border-sienna resize-y"
            placeholder={"# About this project\n\nWrite your markdown here…"}
          />
          <div className="flex items-center gap-3 mt-3">
            <button
              onClick={handleSave}
              disabled={saving}
              className="bg-sienna text-paper font-mono text-sm uppercase tracking-wider px-4 py-2 rounded-sm hover:bg-sienna/90 disabled:opacity-50 transition-colors"
            >
              {saving ? "Saving…" : "Save"}
            </button>
            {saved && <span className="font-mono text-xs text-survey-green">Saved.</span>}
          </div>
        </>
      )}
    </div>
  );
}
