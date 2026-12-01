const EARTH_RADIUS_METERS = 6371000;

/**
 * Computes great-circle distance in meters between two WGS84 coordinates.
 */
export function haversineDistanceMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

/**
 * Formats distance in meters into a concise Russian label (e.g. "340 м" or "1.4 км").
 */
export function formatDistance(meters) {
  if (typeof meters !== 'number' || Number.isNaN(meters)) return '';
  if (meters < 1000) {
    return `${Math.max(10, Math.round(meters / 10) * 10)} м`;
  }
  return `${(meters / 1000).toFixed(1).replace('.', ',')} км`;
}

/**
 * Estimates walking duration in minutes (~4.8 km/h = 80 m/min).
 */
export function estimateWalkingMinutes(meters) {
  if (typeof meters !== 'number' || Number.isNaN(meters)) return null;
  return Math.max(1, Math.round(meters / 80));
}

/**
 * Returns the closest `count` parkings sorted by distance from (lat, lng).
 */
export function findNearestParkings(lat, lng, parkings, count = 3) {
  return parkings
    .map((parking) => {
      const distanceMeters = haversineDistanceMeters(
        lat,
        lng,
        parking.lat,
        parking.lng
      );
      return {
        ...parking,
        distanceMeters,
        walkingMinutes: estimateWalkingMinutes(distanceMeters),
      };
    })
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, count);
}

/**
 * Finds the nearest parking with freeSpots > 0, or the closest overall if all are full.
 */
export function findBestAvailableParking(lat, lng, parkings) {
  if (!parkings || parkings.length === 0) return null;

  const withDistances = parkings.map((parking) => {
    const distanceMeters = haversineDistanceMeters(
      lat,
      lng,
      parking.lat,
      parking.lng
    );
    return {
      ...parking,
      distanceMeters,
      walkingMinutes: estimateWalkingMinutes(distanceMeters),
    };
  });

  withDistances.sort((a, b) => a.distanceMeters - b.distanceMeters);
  const available = withDistances.find((p) => p.freeSpots > 0);
  return available || withDistances[0];
}
