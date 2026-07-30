"use client";

import { useState } from "react";
import type { SiteDetail } from "@/lib/server/sites-data";
import ImageCarousel from "./image-carousel";

type Props = {
  site: SiteDetail | null;
  loading: boolean;
  onClose: () => void;
};

function formatYear(year: number | null): string {
  if (year === null) return "";
  return year < 0 ? `${Math.abs(year)} BCE` : `${year} CE`;
}

function formatAgeRange(site: SiteDetail): string {
  if (site.ageEstLabel) return site.ageEstLabel;
  const { ageEstYearStart, ageEstYearEnd } = site;
  if (ageEstYearStart === null && ageEstYearEnd === null) return "Date unknown";
  if (ageEstYearStart === ageEstYearEnd) return formatYear(ageEstYearStart);
  if (ageEstYearEnd === null) return `${formatYear(ageEstYearStart)} – present`;
  return `${formatYear(ageEstYearStart)} – ${formatYear(ageEstYearEnd)}`;
}

export default function SiteSidebar({ site, loading, onClose }: Props) {
  const [carouselOpen, setCarouselOpen] = useState(false);
  const [carouselStartIndex, setCarouselStartIndex] = useState(0);

  const isOpen = site !== null || loading;

  return (
    <>
      <aside
        className={`absolute top-0 right-0 h-full w-full sm:w-[26rem] z-[1100] bg-white border-l border-ink-faint/40 shadow-2xl transition-transform duration-300 ease-out ${isOpen ? "translate-x-0" : "translate-x-full"
          }`}
      >
        {site && (
          <div className="h-full flex flex-col">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3 border-b border-ink-faint/30">
              <div>
                <h2 className="font-display text-2xl leading-tight">{site.primaryName}</h2>
                {site.names.length > 1 && (
                  <p className="font-body text-xs text-gray-500 mt-1 italic">
                    also: {site.names.filter((n) => !n.isPrimary).map((n) => n.name).join(", ")}
                  </p>
                )}
                <p className="font-mono text-xs text-sienna mt-1.5">{formatAgeRange(site)}</p>
              </div>
              <button
                onClick={onClose}
                aria-label="Close"
                className="font-mono text-ink-faint hover:text-sienna text-4xl leading-none mt-1"
              >
                ×
              </button>
            </div>

            <div className="flex-1 overflow-y-auto archival-scroll px-5 py-4">
              {/* Tags */}
              {site.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {site.tags.map((tag) => (
                    <span
                      key={tag.id}
                      className="px-2 py-0.5 rounded-full text-xs border border-survey-green/50 text-survey-green"
                    >
                      {tag.label}
                    </span>
                  ))}
                </div>
              )}

              {/* Images */}
              {site.images.length > 0 && (
                <div className="grid grid-cols-3 gap-1.5 mb-4">
                  {site.images.map((img, i) => (
                    <button
                      key={img.id}
                      onClick={() => {
                        setCarouselStartIndex(i);
                        setCarouselOpen(true);
                      }}
                      className="aspect-square overflow-hidden rounded-sm border border-ink-faint/30 hover:opacity-80 transition-opacity"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/uploads/sites/${site.id}/${img.filename}`}
                        alt={img.caption || site.primaryName}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Description */}
              {site.description ? (
                <p className="font-body text-sm leading-relaxed whitespace-pre-wrap">
                  {site.description}
                </p>
              ) : (
                <p className="font-body text-sm text-ink-faint italic">
                  No description recorded yet.
                </p>
              )}

              {/* Coordinates, ledger-style */}
              <div className="mt-6 pt-3 border-t border-ink-faint/20 font-mono text-[11px] text-ink-faint">
                {site.latitude.toFixed(5)}, {site.longitude.toFixed(5)}
              </div>
            </div>
          </div>
        )}

        {loading && !site && (
          <div className="h-full flex items-center justify-center font-mono text-sm text-ink-faint">
            Loading…
          </div>
        )}
      </aside>

      {site && site.images.length > 0 && (
        <ImageCarousel
          images={site.images}
          siteId={site.id}
          startIndex={carouselStartIndex}
          open={carouselOpen}
          onClose={() => setCarouselOpen(false)}
        />
      )}
    </>
  );
}
