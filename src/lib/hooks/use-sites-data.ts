"use client";

import { useEffect, useState, useCallback } from "react";
import type { SiteListItem, SiteDetail } from "@/lib/server/sites-data";

export type TagWithCount = { id: number; label: string; slug: string; siteCount: number };
export type Period = { id: number; label: string; yearStart: number; yearEnd: number; sortOrder: number };

export function useTags() {
  const [tags, setTags] = useState<TagWithCount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/tags")
      .then((r) => r.json())
      .then((d) => setTags(d.tags ?? []))
      .finally(() => setLoading(false));
  }, []);

  return { tags, loading };
}

export function usePeriods() {
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/periods")
      .then((r) => r.json())
      .then((d) => setPeriods(d.periods ?? []))
      .finally(() => setLoading(false));
  }, []);

  return { periods, loading };
}

export function useSites(filters: { tagSlugs: string[]; periodId: number | null; periods: Period[] }) {
  const [sites, setSites] = useState<SiteListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const { tagSlugs, periodId, periods } = filters;

  useEffect(() => {
    const params = new URLSearchParams();
    if (tagSlugs.length > 0) params.set("tags", tagSlugs.join(","));

    if (periodId !== null) {
      const period = periods.find((p) => p.id === periodId);
      if (period) {
        params.set("yearStart", String(period.yearStart));
        params.set("yearEnd", String(period.yearEnd));
      }
    }

    setLoading(true);
    fetch(`/api/sites?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setSites(d.sites ?? []))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tagSlugs.join(","), periodId]);

  return { sites, loading };
}

export function useSiteDetail(siteId: number | null) {
  const [site, setSite] = useState<SiteDetail | null>(null);
  const [loading, setLoading] = useState(false);

  const refetch = useCallback(() => {
    if (siteId === null) {
      setSite(null);
      return;
    }
    setLoading(true);
    fetch(`/api/sites/${siteId}`)
      .then((r) => r.json())
      .then((d) => setSite(d.site ?? null))
      .finally(() => setLoading(false));
  }, [siteId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { site, loading, refetch };
}
