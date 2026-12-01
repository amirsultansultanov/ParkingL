const NOMINATIM_ENDPOINT = 'https://nominatim.openstreetmap.org/search';
const CACHE_PREFIX = 'tashkent_parking_nom_v1:';

/**
 * Searches OpenStreetMap Nominatim within Tashkent bounding box.
 * Caches results in sessionStorage to respect Nominatim's 1 req/sec policy.
 */
export async function searchTashkentNominatim(query, signal) {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const cacheKey = `${CACHE_PREFIX}${trimmed.toLowerCase()}`;
  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }
  } catch {
    // sessionStorage may be unavailable in restricted contexts
  }

  const params = new URLSearchParams({
    q: trimmed,
    countrycodes: 'uz',
    viewbox: '69.10,41.40,69.42,41.18',
    bounded: '1',
    format: 'json',
    limit: '5',
    'accept-language': 'ru',
  });

  const response = await fetch(`${NOMINATIM_ENDPOINT}?${params.toString()}`, {
    signal,
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Nominatim HTTP ${response.status}`);
  }

  const raw = await response.json();
  const normalized = (Array.isArray(raw) ? raw : []).map((item) => {
    const parts = (item.display_name || '').split(',').map((s) => s.trim());
    const title = parts[0] || trimmed;
    const subtitle = parts.slice(1, 3).join(', ');
    return {
      id: `nom-${item.place_id}`,
      name: title,
      subtitle: subtitle || 'Ташкент, Узбекистан',
      lat: Number(item.lat),
      lng: Number(item.lon),
      source: 'nominatim',
    };
  });

  try {
    sessionStorage.setItem(cacheKey, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota errors
  }

  return normalized;
}
