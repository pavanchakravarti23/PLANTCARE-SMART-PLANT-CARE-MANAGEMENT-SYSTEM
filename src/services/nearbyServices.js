/**
 * Real-World Geographic & Nearby Agricultural Services (Zero API Key).
 * - OpenStreetMap Nominatim for Reverse Geocoding (GPS -> Village/District/Pin Code)
 * - OpenStreetMap Overpass API for real physical Nurseries, Farm Shops & Agri Offices
 * - Optional India Open Government Data (data.gov.in Agmarknet) Mandi Price fetch
 */

export function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

/**
 * Reverse-geocodes GPS coordinates into Village/Town, District, State, and Pin Code.
 */
export async function reverseGeocodeLocation(latitude, longitude) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
    latitude
  )}&lon=${encodeURIComponent(longitude)}&addressdetails=1`;
  const res = await fetch(url, {
    headers: { Accept: 'application/json' }
  });
  if (!res.ok) throw new Error('Reverse geocoding failed.');
  const data = await res.json();
  const addr = data.address || {};
  const locality =
    addr.village || addr.suburb || addr.town || addr.city || addr.municipality || 'Current Area';
  const district = addr.state_district || addr.county || '';
  const state = addr.state || '';
  const postcode = addr.postcode || '';
  const country = addr.country || '';

  return {
    name: [locality, district, state, postcode].filter(Boolean).join(', '),
    locality,
    district,
    state,
    postcode,
    country,
    latitude: Number(latitude),
    longitude: Number(longitude)
  };
}

function classifyOverpassElement(tags = {}) {
  if (tags.shop === 'garden_centre' || tags.landuse === 'plant_nursery') {
    return 'Plant Nursery / Garden Centre';
  }
  if (tags.shop === 'agrarian' || tags.shop === 'farm') {
    return 'Agri Input / Farm Supply';
  }
  if (tags.amenity === 'research_institute') {
    return 'Agricultural Research / Lab';
  }
  if (tags.office === 'agricultural' || tags.office === 'government') {
    return 'Agri / Civic Office';
  }
  return 'Agricultural Service';
}

/**
 * Queries real OpenStreetMap POIs (nurseries, farm supply shops, agri offices)
 * within radiusMeters around the user's live coordinates.
 */
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
];

async function fetchNominatimNearbyFallback(latitude, longitude) {
  const delta = 0.14; // ~15 km bounding box
  const viewbox = `${longitude - delta},${latitude + delta},${longitude + delta},${latitude - delta}`;
  const queries = [
    { q: 'plant nursery', category: 'Plant Nursery / Garden Centre' },
    { q: 'agriculture office', category: 'Agri / Civic Office' }
  ];

  const results = [];
  for (const item of queries) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
        item.q
      )}&bounded=1&viewbox=${encodeURIComponent(viewbox)}&limit=10`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) continue;
      const rows = await res.json();
      for (const r of rows) {
        const lat = Number(r.lat);
        const lon = Number(r.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        results.push({
          id: `nom-${r.place_id}`,
          name: r.name || r.display_name?.split(',')[0] || item.category,
          category: item.category,
          address: r.display_name || 'OpenStreetMap location',
          phone: '',
          latitude: lat,
          longitude: lon,
          distanceKm: haversineKm(latitude, longitude, lat, lon)
        });
      }
    } catch {
      // ignore fallback error
    }
  }
  return results.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 20);
}

function formatOsrStep(step) {
  const maneuver = step.maneuver || {};
  const type = maneuver.type || 'continue';
  const mod = maneuver.modifier ? ` ${maneuver.modifier}` : '';
  const road = step.name ? ` onto ${step.name}` : '';
  const distM = Math.round(step.distance || 0);
  const distLabel = distM >= 1000 ? `${(distM / 1000).toFixed(1)} km` : `${distM} m`;

  if (type === 'depart') return `Start${mod}${road} (${distLabel})`;
  if (type === 'arrive') return 'Arrive at destination';
  if (type === 'turn') return `Turn${mod}${road} (${distLabel})`;
  if (type === 'roundabout' || type === 'rotary') return `Take roundabout${road} (${distLabel})`;
  if (type === 'merge') return `Merge${mod}${road} (${distLabel})`;
  return `Continue${mod}${road} (${distLabel})`;
}

/**
 * Computes real road driving/walking route geometry & turn-by-turn steps via OSRM
 * directly inside the PlantCare map (no external Google Maps redirect).
 */
export async function fetchInMapDirections(fromLat, fromLon, toLat, toLon) {
  const fallbackDistKm = haversineKm(fromLat, fromLon, toLat, toLon);
  const fallback = {
    coordinates: [
      [fromLat, fromLon],
      [toLat, toLon]
    ],
    distanceKm: fallbackDistKm,
    durationMin: Math.max(1, Math.round(fallbackDistKm * 2.5)),
    steps: [`Follow direct bearing (${fallbackDistKm} km) to destination.`],
    mode: 'direct'
  };

  if (
    !Number.isFinite(fromLat) ||
    !Number.isFinite(fromLon) ||
    !Number.isFinite(toLat) ||
    !Number.isFinite(toLon)
  ) {
    return fallback;
  }

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${fromLon},${fromLat};${toLon},${toLat}?overview=full&geometries=geojson&steps=true`;
    const res = await fetch(url);
    if (!res.ok) return fallback;
    const json = await res.json();
    const route = json?.routes?.[0];
    const coords = route?.geometry?.coordinates;
    if (!route || !Array.isArray(coords) || coords.length < 2) return fallback;

    const latLngs = coords.map(([lon, lat]) => [lat, lon]);
    const steps = (route.legs || [])
      .flatMap((leg) => leg.steps || [])
      .map(formatOsrStep)
      .slice(0, 20);

    return {
      coordinates: latLngs,
      distanceKm: Number((route.distance / 1000).toFixed(2)),
      durationMin: Math.max(1, Math.round(route.duration / 60)),
      steps: steps.length > 0 ? steps : fallback.steps,
      mode: 'osrm'
    };
  } catch {
    return fallback;
  }
}

export async function fetchNearbyAgriServices(latitude, longitude, radiusMeters = 10000) {
  const query = `
    [out:json][timeout:5];
    (
      node["shop"~"garden_centre|agrarian|farm"](around:${radiusMeters},${latitude},${longitude});
      way["shop"~"garden_centre|agrarian|farm"](around:${radiusMeters},${latitude},${longitude});
      node["landuse"="plant_nursery"](around:${radiusMeters},${latitude},${longitude});
      way["landuse"="plant_nursery"](around:${radiusMeters},${latitude},${longitude});
      node["office"="agricultural"](around:${radiusMeters},${latitude},${longitude});
      node["amenity"="research_institute"](around:${radiusMeters},${latitude},${longitude});
    );
    out center 25;
  `;

  let json = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 4500) : null;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: `data=${encodeURIComponent(query)}`,
        ...(controller ? { signal: controller.signal } : {})
      });
      if (timer) clearTimeout(timer);
      if (res.ok) {
        json = await res.json();
        break;
      }
    } catch {
      // try next mirror or quick fallback
    }
  }

  if (!json) {
    const fallbackList = await fetchNominatimNearbyFallback(latitude, longitude);
    if (fallbackList.length > 0) return fallbackList;
    throw new Error('OpenStreetMap Overpass mirrors are busy right now. Retry in a few seconds.');
  }
  const seen = new Set();

  return (json.elements || [])
    .map((el) => {
      const lat = el.lat ?? el.center?.lat;
      const lon = el.lon ?? el.center?.lon;
      if (typeof lat !== 'number' || typeof lon !== 'number') return null;

      const tags = el.tags || {};
      const category = classifyOverpassElement(tags);
      const name = tags.name || tags['name:en'] || `${category} (#${el.id})`;
      const dedupeKey = `${name}:${lat.toFixed(3)}:${lon.toFixed(3)}`;
      if (seen.has(dedupeKey)) return null;
      seen.add(dedupeKey);

      const address = [tags['addr:street'], tags['addr:suburb'], tags['addr:city'], tags['addr:postcode']]
        .filter(Boolean)
        .join(', ');

      return {
        id: `${el.type}-${el.id}`,
        name,
        category,
        address: address || 'OpenStreetMap verified location',
        phone: tags.phone || tags['contact:phone'] || '',
        latitude: lat,
        longitude: lon,
        distanceKm: haversineKm(latitude, longitude, lat, lon)
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 25);
}

/**
 * Optional live Agmarknet Mandi price fetch via data.gov.in open API.
 * Requires a free user-registered data.gov.in API key.
 */
export async function fetchMandiPricesFromGovApi({ apiKey, state = '', district = '', commodity = '' }) {
  if (!apiKey) throw new Error('Enter a free data.gov.in API key first.');
  const params = new URLSearchParams({
    'api-key': apiKey.trim(),
    format: 'json',
    limit: '25'
  });
  if (state.trim()) params.set('filters[state]', state.trim());
  if (district.trim()) params.set('filters[district]', district.trim());
  if (commodity.trim()) params.set('filters[commodity]', commodity.trim());

  const url = `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Agmarknet API request failed.');
  const json = await res.json();
  return (json.records || []).map((r, idx) => ({
    id: `gov-mandi-${idx}-${r.market || ''}-${r.commodity || ''}`,
    mandiName: `${r.market || 'Mandi'}, ${r.district || ''}`,
    state: r.state || '',
    crop: r.commodity || 'Crop',
    variety: r.variety || 'Standard',
    minPrice: Number(r.min_price) || 0,
    modalPrice: Number(r.modal_price) || 0,
    maxPrice: Number(r.max_price) || 0,
    date: r.arrival_date || new Date().toISOString().slice(0, 10),
    source: 'Agmarknet (data.gov.in)'
  }));
}
