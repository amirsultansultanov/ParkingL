# Changelog

## [1.0.2] - 2026-12-01

### Added
- Added 6 new parking spots around **Sehriyo School** (Olmazor district, Ziyo St / Beruniy metro) and **InterContinental Tashkent** (Yunusabad district, Shahrisabz St) in `src/data/parkings.json`.
- Added Sehriyo School and InterContinental Tashkent to `src/data/landmarks.json` for instant search.

## [1.0.1] - 2026-12-01

### Fixed
- Switched Leaflet tile layer to free OpenStreetMap tiles (`tile.openstreetmap.org`) with light CSS styling to avoid CartoDB's `API KEY REQUIRED` watermark.
- Added inline SVG favicon in `index.html` and `id`/`name` attributes on the search input.
- Added `.github/workflows/deploy.yml` for automatic Vite build & GitHub Pages deployment.

## [1.0.0] - 2026-12-01

### Added
- Initial implementation of the static Tashkent Parking Map web application (`package.json`, `vite.config.js`, `index.html`).
- Static Tashkent parking dataset (`src/data/parkings.json`, 20 locations across Tashkent districts) and landmarks dataset (`src/data/landmarks.json`, 16 popular destinations).
- Geodesic utilities (`src/utils/geo.js`) for Haversine distance, walking time estimation, and nearest/available parking lookup.
- OpenStreetMap Nominatim search service (`src/services/nominatimService.js`) bounded to Tashkent with `sessionStorage` caching and `AbortController` support.
- Custom Leaflet map hook (`src/hooks/useLeafletMap.js`) with CartoDB Positron light tiles, Tashkent `maxBounds`, color-coded `L.divIcon` pill markers, destination pin, and user GPS marker.
- Light Yandex-Scooters-inspired UI (`src/styles/index.css`) with full-viewport `100dvh` layout, floating top search bar + 1:1 geolocation button (`src/components/TopSearchBar.jsx`), informational bottom sheet (`src/components/ParkingBottomSheet.jsx`), and legend/toast (`src/components/MapLegendOrToast.jsx`).
- Project documentation in `README.md`.
