import { useEffect, useRef, useCallback } from 'react';
import L from 'leaflet';

export const TASHKENT_CENTER = [41.2995, 69.2401];
const DEFAULT_ZOOM = 13;
const TASHKENT_BOUNDS = L.latLngBounds([41.16, 69.08], [41.42, 69.44]);

function getOccupancyStatus(parking) {
  if (parking.freeSpots <= 0) return 'full';
  const ratio = parking.freeSpots / Math.max(1, parking.totalSpots);
  if (ratio <= 0.25) return 'low';
  return 'available';
}

function createParkingIcon(parking, isSelected, isNearest) {
  const status = getOccupancyStatus(parking);
  const classes = [
    'parking-pin',
    `parking-pin--${status}`,
    isSelected ? 'parking-pin--selected' : '',
    isNearest ? 'parking-pin--nearest' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const html = `
    <div class="${classes}" role="button" aria-label="${parking.name}">
      <span class="parking-pin__badge">P</span>
      <span class="parking-pin__count">${parking.freeSpots}</span>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'parking-pin-wrapper',
    iconSize: [58, 30],
    iconAnchor: [29, 15],
  });
}

function createDestinationIcon(label) {
  const safeLabel = (label || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = `
    <div class="dest-pin">
      <div class="dest-pin__dot"></div>
      <div class="dest-pin__stem"></div>
      ${safeLabel ? `<div class="dest-pin__label">${safeLabel}</div>` : ''}
    </div>
  `;

  return L.divIcon({
    html,
    className: 'dest-pin-wrapper',
    iconSize: [28, 36],
    iconAnchor: [14, 34],
  });
}

function createUserLocationIcon() {
  return L.divIcon({
    html: '<div class="user-pin"><div class="user-pin__pulse"></div><div class="user-pin__dot"></div></div>',
    className: 'user-pin-wrapper',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

export function useLeafletMap({
  containerRef,
  parkings,
  selectedParkingId,
  nearestParkingIds,
  destination,
  userLocation,
  onSelectParking,
  onMapClick,
}) {
  const mapRef = useRef(null);
  const parkingMarkersRef = useRef(new Map());
  const destinationMarkerRef = useRef(null);
  const userMarkerRef = useRef(null);
  const onSelectParkingRef = useRef(onSelectParking);
  const onMapClickRef = useRef(onMapClick);

  onSelectParkingRef.current = onSelectParking;
  onMapClickRef.current = onMapClick;

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return undefined;

    const map = L.map(el, {
      center: TASHKENT_CENTER,
      zoom: DEFAULT_ZOOM,
      minZoom: 11,
      maxZoom: 18,
      maxBounds: TASHKENT_BOUNDS,
      maxBoundsViscosity: 0.75,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19,
      }
    ).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    map.on('click', () => {
      onMapClickRef.current?.();
    });

    mapRef.current = map;

    return () => {
      parkingMarkersRef.current.clear();
      destinationMarkerRef.current = null;
      userMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, [containerRef]);

  // Sync parking markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const nearestSet = new Set(nearestParkingIds || []);
    const existing = parkingMarkersRef.current;

    // Create or update markers
    parkings.forEach((parking) => {
      const isSelected = parking.id === selectedParkingId;
      const isNearest = nearestSet.has(parking.id);
      const icon = createParkingIcon(parking, isSelected, isNearest);
      const zIndexOffset = isSelected ? 1000 : isNearest ? 500 : 0;

      if (existing.has(parking.id)) {
        const marker = existing.get(parking.id);
        marker.setIcon(icon);
        marker.setZIndexOffset(zIndexOffset);
      } else {
        const marker = L.marker([parking.lat, parking.lng], {
          icon,
          zIndexOffset,
        }).addTo(map);

        marker.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          onSelectParkingRef.current?.(parking);
        });

        existing.set(parking.id, marker);
      }
    });
  }, [parkings, selectedParkingId, nearestParkingIds]);

  // Sync destination marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (destinationMarkerRef.current) {
      destinationMarkerRef.current.remove();
      destinationMarkerRef.current = null;
    }

    if (destination && typeof destination.lat === 'number' && typeof destination.lng === 'number') {
      destinationMarkerRef.current = L.marker(
        [destination.lat, destination.lng],
        {
          icon: createDestinationIcon(destination.name),
          zIndexOffset: 900,
          interactive: false,
        }
      ).addTo(map);
    }
  }, [destination]);

  // Sync user GPS marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (userLocation && typeof userLocation.lat === 'number' && typeof userLocation.lng === 'number') {
      userMarkerRef.current = L.marker(
        [userLocation.lat, userLocation.lng],
        {
          icon: createUserLocationIcon(),
          zIndexOffset: 950,
          interactive: false,
        }
      ).addTo(map);
    }
  }, [userLocation]);

  const flyTo = useCallback((lat, lng, zoom = 15) => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo([lat, lng], zoom, {
      duration: 0.75,
      easeLinearity: 0.25,
    });
  }, []);

  const fitBounds = useCallback((points, options = {}) => {
    const map = mapRef.current;
    if (!map || !points || points.length === 0) return;
    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
    map.fitBounds(bounds, {
      paddingTopLeft: [32, 120],
      paddingBottomRight: [32, 240],
      maxZoom: 15,
      animate: true,
      ...options,
    });
  }, []);

  return { flyTo, fitBounds };
}
