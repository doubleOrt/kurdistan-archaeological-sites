"use client";

import { useState, useRef, useEffect } from "react";
import type { TagWithCount, Period } from "@/lib/hooks/use-sites-data";

type Props = {
  tags: TagWithCount[];
  periods: Period[];
  selectedTagSlugs: string[];
  selectedPeriodId: number | null;
  onToggleTag: (slug: string) => void;
  onSelectPeriod: (id: number | null) => void;
  onResetTags: () => void;
  onResetPeriod: () => void;
  onResetAll: () => void;
};

export default function FilterBar({
  tags,
  periods,
  selectedTagSlugs,
  selectedPeriodId,
  onToggleTag,
  onSelectPeriod,
  onResetTags,
  onResetPeriod,
  onResetAll,
}: Props) {
  const [openPanel, setOpenPanel] = useState<"tags" | "period" | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenPanel(null);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const hasActiveFilters = selectedTagSlugs.length > 0 || selectedPeriodId !== null;
  const selectedPeriod = periods.find((p) => p.id === selectedPeriodId);

  return (
    <div
      ref={containerRef}
      className="absolute top-4 left-4 z-[1000] flex flex-col gap-2 max-w-[min(90vw,22rem)]"
    >
      <div className="bg-white/95 rounded-sm shadow-md backdrop-blur-[2px]">
        {/* Legend-box header strip */}
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-ink-faint/30">
          <span className="font-mono text-[10px] uppercase tracking-widest ">
            Filters
          </span>
          {hasActiveFilters && (
            <button
              onClick={onResetAll}
              className="font-mono text-[10px] uppercase tracking-wider text-sienna hover:underline"
            >
              Reset all
            </button>
          )}
        </div>

        <div className="flex flex-col divide-y divide-black/10">
          {/* Period filter */}
          <div className="px-3 py-2">
            <button
              onClick={() => setOpenPanel(openPanel === "period" ? null : "period")}
              className="w-full flex items-center justify-between text-left cursor-pointer"
            >
              <span className="font-display text-sm">
                Period&nbsp;&nbsp;
                {selectedPeriod && (
                  <span className="text-sienna"> · {selectedPeriod.label}</span>
                )}
              </span>
              <span className="font-mono text-xs text-ink-faint">
                {openPanel === "period" ? "−" : "+"}
              </span>
            </button>

            {openPanel === "period" && (
              <div className="mt-2 max-h-64 overflow-y-auto archival-scroll flex flex-col gap-0.5">
                {periods.map((period) => (
                  <button
                    key={period.id}
                    onClick={() => onSelectPeriod(period.id === selectedPeriodId ? null : period.id)}
                    className={`text-left px-2 py-1 rounded-sm text-sm transition-colors ${period.id === selectedPeriodId
                      ? "bg-sienna/15 text-sienna"
                      : "hover:bg-ink-faint/10"
                      }`}
                  >
                    {period.label}
                  </button>
                ))}
                {selectedPeriodId !== null && (
                  <button
                    onClick={onResetPeriod}
                    className="text-left px-2 py-1 mt-1 font-mono text-[10px] uppercase tracking-wider text-ink-faint hover:text-sienna"
                  >
                    Clear period
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Tag filter */}
          <div className="px-3 py-2">
            <button
              onClick={() => setOpenPanel(openPanel === "tags" ? null : "tags")}
              className="w-full flex items-center justify-between text-left cursor-pointer"
            >
              <span className="font-display text-sm">
                Tags
                {selectedTagSlugs.length > 0 && (
                  <span className="text-sienna"> · {selectedTagSlugs.length} selected</span>
                )}
              </span>
              <span className="font-mono text-xs text-ink-faint">
                {openPanel === "tags" ? "−" : "+"}
              </span>
            </button>

            {openPanel === "tags" && (
              <div className="mt-2 max-h-64 overflow-y-auto archival-scroll flex flex-wrap gap-1.5">
                {tags.map((tag) => {
                  const isSelected = selectedTagSlugs.includes(tag.slug);
                  return (
                    <button
                      key={tag.id}
                      onClick={() => onToggleTag(tag.slug)}
                      className={`px-2 py-0.5 rounded-full text-xs border transition-colors ${isSelected
                        ? "bg-survey-green text-paper border-survey-green"
                        : "border-ink-faint/40 text-ink hover:border-survey-green"
                        }`}
                    >
                      {tag.label}
                      <span className="opacity-60"> {tag.siteCount}</span>
                    </button>
                  );
                })}
                {selectedTagSlugs.length > 0 && (
                  <button
                    onClick={onResetTags}
                    className="px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-faint hover:text-sienna"
                  >
                    Clear tags
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
