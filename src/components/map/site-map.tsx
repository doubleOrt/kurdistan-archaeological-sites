"use client";

import { MapContainer, TileLayer, Marker, useMap, ZoomControl } from "react-leaflet";
// import MarkerClusterGroup from "react-leaflet-cluster";
import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import {
  TILE_URL,
  TILE_ATTRIBUTION,
  TILE_MAX_ZOOM,
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
} from "@/lib/map-config";
import type { SiteListItem } from "@/lib/server/sites-data";
import L from "leaflet";

type Props = {
  sites: SiteListItem[];
  selectedSiteId: number | null;
  onSelectSite: (id: number) => void;
};

export const createMarkerIcon = (color = '#F59E0B') =>
  L.divIcon({
    html: `
    <div class="group cursor-pointer transition-transform duration-200 hover:scale-105 hover:opacity-75">
      <svg width="30" height="30" viewBox="0 0 24 24">
        <path
          d="M12 22s7-5.686 7-13a7 7 0 1 0-14 0c0 7.314 7 13 7 13z"
          fill="${color}"
          stroke="white"
          stroke-width="1"
        />
        <circle
          cx="12"
          cy="9"
          r="3"
          fill="white"
        />
      </svg>
      </div>
    `,
    className: '',
    iconSize: [40, 40],
    iconAnchor: [20, 40],
  });

// Imperatively pans/zooms the map to a site when it's selected from a
// source other than clicking its marker directly (e.g. a future search
// box, or re-selecting from the sidebar). Doesn't fight the user's own
// pan/zoom otherwise — only triggers on selectedSiteId changes.
function FlyToSelected({
  sites,
  selectedSiteId,
}: {
  sites: SiteListItem[];
  selectedSiteId: number | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (selectedSiteId === null) return;
    const site = sites.find((s) => s.id === selectedSiteId);
    if (!site) return;
    map.flyTo([site.latitude, site.longitude], Math.max(map.getZoom(), 9), {
      duration: 0.6,
    });
  }, [selectedSiteId, sites, map]);

  return null;
}

export default function SiteMap({ sites, selectedSiteId, onSelectSite }: Props) {
  return (
    <MapContainer
      center={DEFAULT_MAP_CENTER}
      zoom={DEFAULT_MAP_ZOOM}
      maxZoom={TILE_MAX_ZOOM}
      className="h-full w-full"
      zoomControl={false}
    >
      <ZoomControl position="topright" />
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={TILE_MAX_ZOOM} />

      {/* <MarkerClusterGroup chunkedLoading showCoverageOnHover={false} maxClusterRadius={50}> */}
      {sites.map((site) => (
        <Marker
          key={site.id}
          position={[site.latitude, site.longitude]}
          icon={createMarkerIcon()}
          eventHandlers={{
            click: () => onSelectSite(site.id),
          }}
        />
      ))}
      {/* </MarkerClusterGroup> */}

      <FlyToSelected sites={sites} selectedSiteId={selectedSiteId} />
    </MapContainer>
  );
}
