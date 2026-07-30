"use client";

import { useEffect, useState } from "react";

type Tag = { id: number; label: string; slug: string; siteCount: number };

export default function AdminTagsPage() {
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  function loadTags() {
    setLoading(true);
    fetch("/api/admin/tags")
      .then((r) => r.json())
      .then((d) => setTags(d.tags ?? []))
      .finally(() => setLoading(false));
  }

  useEffect(loadTags, []);

  async function handleRename(id: number) {
    const res = await fetch(`/api/admin/tags/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: editValue }),
    });
    const data = await res.json();
    if (res.ok) {
      setMessage(
        data.merged
          ? `Merged into existing tag "${data.survivingTag.label}".`
          : `Renamed to "${data.tag.label}".`
      );
      setEditingId(null);
      loadTags();
    } else {
      setMessage(data.error ?? "Failed to rename tag");
    }
  }

  async function handleDelete(id: number, label: string) {
    if (!confirm(`Delete tag "${label}"? This removes it from all sites but does not delete the sites themselves.`)) {
      return;
    }
    const res = await fetch(`/api/admin/tags/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMessage(`Deleted "${label}".`);
      loadTags();
    }
  }

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="font-display text-2xl mb-2">Tags</h1>
      <p className="font-mono text-xs text-paper/50 mb-6">
        Rename a tag to merge it into an existing one with the same name. Delete removes a tag
        from all sites without deleting the sites.
      </p>

      {message && (
        <p className="font-mono text-xs text-survey-green mb-4 bg-survey-green/10 px-3 py-2 rounded-sm">
          {message}
        </p>
      )}

      {loading ? (
        <p className="font-mono text-sm text-paper/50">Loading…</p>
      ) : (
        <div className="border border-paper/10 rounded-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-deep-ink-panel font-mono text-xs uppercase tracking-wider text-paper/50">
                <th className="text-left px-4 py-2.5">Label</th>
                <th className="text-left px-4 py-2.5">Sites</th>
                <th className="px-4 py-2.5"></th>
              </tr>
            </thead>
            <tbody>
              {tags.map((tag) => (
                <tr key={tag.id} className="border-t border-paper/10">
                  <td className="px-4 py-2.5">
                    {editingId === tag.id ? (
                      <input
                        autoFocus
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleRename(tag.id)}
                        className="bg-deep-ink-panel border border-sienna rounded-sm px-2 py-1 font-body text-sm focus:outline-none"
                      />
                    ) : (
                      tag.label
                    )}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-paper/50">{tag.siteCount}</td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    {editingId === tag.id ? (
                      <>
                        <button
                          onClick={() => handleRename(tag.id)}
                          className="font-mono text-xs text-survey-green hover:underline mr-3"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="font-mono text-xs text-paper/40 hover:text-paper"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            setEditingId(tag.id);
                            setEditValue(tag.label);
                          }}
                          className="font-mono text-xs text-sienna hover:underline mr-3"
                        >
                          Rename
                        </button>
                        <button
                          onClick={() => handleDelete(tag.id, tag.label)}
                          className="font-mono text-xs text-paper/40 hover:text-sienna"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
