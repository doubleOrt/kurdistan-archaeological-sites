"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import SiteMapLoader from "@/components/map/site-map-loader";
import FilterBar from "@/components/filters/filter-bar";
import SiteSidebar from "@/components/sidebar/site-sidebar";
import { useTags, usePeriods, useSites, useSiteDetail } from "@/lib/hooks/use-sites-data";

export default function Home() {
  const [selectedTagSlugs, setSelectedTagSlugs] = useState<string[]>([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState<number | null>(null);
  const [selectedSiteId, setSelectedSiteId] = useState<number | null>(null);

  const { tags } = useTags();
  const { periods } = usePeriods();
  const { sites } = useSites({
    tagSlugs: selectedTagSlugs,
    periodId: selectedPeriodId,
    periods,
  });
  const { site: siteDetail, loading: siteLoading } = useSiteDetail(selectedSiteId);

  const toggleTag = (slug: string) => {
    setSelectedTagSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const siteCountLabel = useMemo(() => {
    const hasFilters = selectedTagSlugs.length > 0 || selectedPeriodId !== null;
    return hasFilters ? `${sites.length} sites match` : `${sites.length} sites`;
  }, [sites.length, selectedTagSlugs.length, selectedPeriodId]);

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      <SiteMapLoader
        sites={sites}
        selectedSiteId={selectedSiteId}
        onSelectSite={setSelectedSiteId}
      />

      <FilterBar
        tags={tags}
        periods={periods}
        selectedTagSlugs={selectedTagSlugs}
        selectedPeriodId={selectedPeriodId}
        onToggleTag={toggleTag}
        onSelectPeriod={setSelectedPeriodId}
        onResetTags={() => setSelectedTagSlugs([])}
        onResetPeriod={() => setSelectedPeriodId(null)}
        onResetAll={() => {
          setSelectedTagSlugs([]);
          setSelectedPeriodId(null);
        }}
      />

      {/* Site count, bottom-left — quiet, informational, not a UI control */}
      <div className="absolute bottom-4 left-4 z-[900] font-mono text-[10px] uppercase tracking-widest text-ink-faint bg-paper/80 px-2 py-1 rounded-sm pointer-events-none">
        {siteCountLabel}
      </div>

      {/* About/Contact link — deliberately minimal, bottom-right corner,
          small enough to never compete with the map for attention. */}
      <Link
        href="/about"
        className="absolute bottom-4 right-4 z-[900] font-mono text-[10px] uppercase tracking-widest text-ink-faint/70 hover:text-sienna transition-colors"
      >
        About · Contact
      </Link>

      <SiteSidebar
        site={siteDetail}
        loading={siteLoading}
        onClose={() => setSelectedSiteId(null)}
      />
    </div>
  );
}
