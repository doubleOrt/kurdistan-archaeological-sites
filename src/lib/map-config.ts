// Centralized tile-layer config. OpenTopoMap is free, requires no API key,
// and gives the terrain/topographic look we want — but it's run on
// donated infrastructure with no uptime guarantee, so this is deliberately
// the ONE place to swap providers if it ever goes down or rate-limits us.
//
// Alternatives if needed later (both require a free-tier API key):
//   - Stadia Maps "stamen_terrain" or "outdoors" style
//   - Thunderforest "Landscape" style
//
// To swap: change TILE_URL and TILE_ATTRIBUTION below. Nothing else in the
// app needs to change.
// export const TILE_URL = "https://tile.opentopomap.org/{z}/{x}/{y}.png";
export const TILE_URL = "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";
export const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, ' +
  '<a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)';
export const TILE_MAX_ZOOM = 17;

// Rough bounding box for "Greater Kurdistan" (parts of Iraq, Turkey, Syria,
// Iran) — used as the default map view on first load. Real dataset spans
// roughly lat 33.9–41.2, lon 36.6–48.2.
export const DEFAULT_MAP_CENTER: [number, number] = [37.5, 42.4];
export const DEFAULT_MAP_ZOOM = 6;
