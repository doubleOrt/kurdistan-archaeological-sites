"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";

type AdminSiteListItem = {
  id: number;
  primaryName: string;
  latitude: number;
  longitude: number;
  ageEstYearStart: number | null;
  ageEstYearEnd: number | null;
  ageEstLabel: string;
  updatedAt: string;
};

function formatAge(site: AdminSiteListItem): string {
  if (site.ageEstLabel) return site.ageEstLabel;
  if (site.ageEstYearStart === null) return "—";
  const fmt = (y: number) => (y < 0 ? `${Math.abs(y)} BCE` : `${y} CE`);
  if (site.ageEstYearStart === site.ageEstYearEnd) return fmt(site.ageEstYearStart);
  if (site.ageEstYearEnd === null) return `${fmt(site.ageEstYearStart)} –`;
  return `${fmt(site.ageEstYearStart)} – ${fmt(site.ageEstYearEnd)}`;
}

export default function AdminSitesPage() {
  const [sites, setSites] = useState<AdminSiteListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/admin/sites")
      .then((r) => r.json())
      .then((d) => setSites(d.sites ?? []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return sites;
    const q = search.toLowerCase();
    return sites.filter((s) => s.primaryName.toLowerCase().includes(q));
  }, [sites, search]);

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl">Sites</h1>
        <Link
          href="/admin/sites/new"
          className="bg-sienna text-paper font-mono text-sm uppercase tracking-wider px-4 py-2 rounded-sm hover:bg-sienna/90 transition-colors"
        >
          + New site
        </Link>
      </div>

      <input
        type="text"
        placeholder="Search by name…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-sm bg-deep-ink-panel border border-paper/20 rounded-sm px-3 py-2 text-paper font-body text-sm mb-5 focus:outline-none focus:border-sienna"
      />

      {loading ? (
        <p className="font-mono text-sm text-paper/50">Loading…</p>
      ) : (
        <div className="border border-paper/10 rounded-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-deep-ink-panel font-mono text-xs uppercase tracking-wider text-paper/50">
                <th className="text-left px-4 py-2.5">Name</th>
                <th className="text-left px-4 py-2.5">Age estimate</th>
                <th className="text-left px-4 py-2.5">Coordinates</th>
                <th className="px-4 py-2.5"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((site) => (
                <tr key={site.id} className="border-t border-paper/10 hover:bg-paper/5">
                  <td className="px-4 py-2.5 font-body">{site.primaryName}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-paper/70">
                    {formatAge(site)}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-paper/50">
                    {site.latitude.toFixed(4)}, {site.longitude.toFixed(4)}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Link
                      href={`/admin/sites/${site.id}`}
                      className="font-mono text-xs uppercase text-sienna hover:underline"
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="font-mono text-sm text-paper/40 px-4 py-6 text-center">
              No sites match &quot;{search}&quot;.
            </p>
          )}
        </div>
      )}

      <p className="font-mono text-xs text-paper/40 mt-3">
        {filtered.length} of {sites.length} sites
      </p>
    </div>
  );
}
