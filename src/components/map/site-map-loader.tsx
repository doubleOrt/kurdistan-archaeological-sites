"use client";

import dynamic from "next/dynamic";
import type { SiteListItem } from "@/lib/server/sites-data";

// Leaflet touches `window`/`document` at module-load time, so it cannot be
// server-rendered. ssr: false here is what makes that safe — Next only
// loads the real map component in the browser.
const SiteMap = dynamic(() => import("./site-map"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full flex items-center justify-center bg-white text-ink-faint font-mono text-sm">
      Loading map…
    </div>
  ),
});

type Props = {
  sites: SiteListItem[];
  selectedSiteId: number | null;
  onSelectSite: (id: number) => void;
};

export default function SiteMapLoader(props: Props) {
  return <SiteMap {...props} />;
}
