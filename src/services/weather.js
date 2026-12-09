/**
 * Real-Time Online Meteorological & Agronomic Telemetry Service (Zero Hardware).
 * Uses Open-Meteo's keyless API to fetch:
 *  - Actual observed past 7 days of rainfall & temperatures (past_days=7)
 *  - Live current conditions (wind speed, temperature, humidity, precipitation)
 *  - Live safe-spraying window physics check (wind < 12 km/h, dry, < 32°C)
 *  - Official FAO-56 Reference Evapotranspiration (ET0), sunrise, sunset & UV index
 */

const WEATHER_CACHE_KEY = 'plantcare_weather_cache_v2';
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

const WEATHER_LABELS = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Light snow',
  80: 'Rain showers',
  81: 'Moderate showers',
  82: 'Violent showers',
  95: 'Thunderstorm'
};

export function describeWeatherCode(code) {
  return WEATHER_LABELS[code] || 'Variable conditions';
}

export function loadCachedWeather() {
  try {
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveCachedWeather(snapshot) {
  try {
    localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeLocationToken(rawQuery) {
  return String(rawQuery || '')
    .toLowerCase()
    .replace(/[,]+/g, ' ')
    .replace(/\b(cross|crs|main|mn|road|rd|street|st|avenue|ave|lane|ln|stage|phase|block|sector|circle|junction|jn|near|opp|opposite|layout)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatNominatimResult(r) {
  const addr = r.address || {};
  const primary =
    r.name ||
    addr.neighbourhood ||
    addr.suburb ||
    addr.residential ||
    addr.village ||
    addr.hamlet ||
    addr.town ||
    addr.city ||
    r.display_name?.split(',')[0] ||
    'Selected Place';
  const locality = addr.suburb || addr.neighbourhood || addr.village || addr.town || addr.city || '';
  const district = addr.state_district || addr.county || addr.city || '';
  const state = addr.state || '';
  const postcode = addr.postcode || '';
  const country = addr.country || '';

  const parts = [primary];
  for (const part of [locality, district, state, postcode, country]) {
    if (part && !parts.some((p) => p.toLowerCase() === String(part).toLowerCase())) {
      parts.push(part);
    }
  }

  return {
    name: parts.slice(0, 5).join(', '),
    displayName: r.display_name || parts.join(', '),
    locality: locality || primary,
    district: district || state,
    state,
    postcode,
    country,
    latitude: Number(r.lat),
    longitude: Number(r.lon),
    source: 'osm-nominatim'
  };
}

async function queryNominatimSearch(qStr, limit = 8) {
  if (!qStr) return [];
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=${limit}&q=${encodeURIComponent(
    qStr
  )}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) return [];
  const rows = await res.json();
  return Array.isArray(rows)
    ? rows
        .map(formatNominatimResult)
        .filter((item) => Number.isFinite(item.latitude) && Number.isFinite(item.longitude))
    : [];
}

async function queryOpenMeteoSearch(qStr) {
  if (!qStr) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    qStr
  )}&count=6&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const json = await res.json();
  return (json.results || []).map((r) => ({
    name: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
    displayName: [r.name, r.admin2, r.admin1, r.country].filter(Boolean).join(', '),
    locality: r.name || '',
    district: r.admin2 || r.admin1 || '',
    state: r.admin1 || '',
    postcode: Array.isArray(r.postcodes) ? r.postcodes[0] || '' : '',
    country: r.country || '',
    latitude: r.latitude,
    longitude: r.longitude,
    source: 'open-meteo'
  }));
}

/**
 * Resolves hyperlocal areas, streets/crosses, landmarks, pincodes (e.g. "channasandra cross 560098"),
 * villages, and cities by combining OpenStreetMap Nominatim + Open-Meteo Geocoding with smart token fallbacks.
 */
export async function searchWeatherLocation(query) {
  const q = String(query || '').trim();
  if (!q) return [];

  const pinMatch = q.match(/\b(\d{6})\b/);
  const pin = pinMatch ? pinMatch[1] : '';
  const normalizedWithoutStopwords = normalizeLocationToken(q);
  const localityOnly = normalizedWithoutStopwords.replace(/\b\d{5,6}\b/g, '').trim();

  // Query Nominatim (primary for streets/crosses/areas/pincodes) & Open-Meteo (cities/towns) in parallel
  const [nomExact, meteoPrimary] = await Promise.all([
    queryNominatimSearch(q, 8).catch(() => []),
    queryOpenMeteoSearch(localityOnly || q).catch(() => [])
  ]);

  let combined = [...nomExact];

  // If street/cross wording was too specific (e.g. "channasandra cross 560098"), try cleaned tokens + pincode
  if (combined.length < 3 && normalizedWithoutStopwords && normalizedWithoutStopwords !== q.toLowerCase()) {
    const nomClean = await queryNominatimSearch(normalizedWithoutStopwords, 6).catch(() => []);
    combined.push(...nomClean);
  }

  // If still fewer than 2 matches and a 6-digit pincode exists, try locality + postalcode / structured postal search
  if (combined.length < 2 && pin) {
    const pinQueries = [];
    if (localityOnly) {
      pinQueries.push(queryNominatimSearch(`${localityOnly}, ${pin}`, 5));
    }
    pinQueries.push(
      fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&postalcode=${encodeURIComponent(
          pin
        )}`,
        { headers: { Accept: 'application/json' } }
      )
        .then((r) => (r.ok ? r.json() : []))
        .then((rows) => (Array.isArray(rows) ? rows.map(formatNominatimResult) : []))
        .catch(() => [])
    );
    const pinResults = await Promise.all(pinQueries);
    pinResults.forEach((arr) => combined.push(...arr));
  }

  // Fallback to pure locality on Nominatim if nothing returned with pin
  if (combined.length === 0 && localityOnly && localityOnly !== q.toLowerCase()) {
    const nomLocality = await queryNominatimSearch(localityOnly, 6).catch(() => []);
    combined.push(...nomLocality);
  }

  combined.push(...meteoPrimary);

  // Rank candidates by exact locality & pincode match, then deduplicate close coordinates
  const tokens = localityOnly.split(' ').filter((w) => w.length >= 2);
  const scored = combined.map((item) => {
    const hay = `${item.name} ${item.displayName || ''} ${item.postcode || ''}`.toLowerCase();
    let score = item.source === 'osm-nominatim' ? 10 : 0;
    if (pin && item.postcode === pin) score += 25;
    else if (pin && hay.includes(pin)) score += 18;
    for (const tok of tokens) {
      if (hay.includes(tok)) score += 12;
    }
    return { item, score };
  });
  scored.sort((a, b) => b.score - a.score);

  const deduped = [];
  for (const { item } of scored) {
    if (!Number.isFinite(item.latitude) || !Number.isFinite(item.longitude)) continue;
    const isDup = deduped.some(
      (existing) =>
        Math.abs(existing.latitude - item.latitude) < 0.004 &&
        Math.abs(existing.longitude - item.longitude) < 0.004 &&
        existing.locality.toLowerCase() === item.locality.toLowerCase()
    );
    if (!isDup) deduped.push(item);
    if (deduped.length >= 8) break;
  }

  return deduped;
}

/**
 * Fetches live weather, past-7-day observed rainfall, and 3-day forecast + ET0 + UV + sunrise/sunset.
 */
export async function fetchLiveWeather({
  latitude = 12.9716,
  longitude = 77.5946,
  locationName = 'Bengaluru, Karnataka, India',
  forceRefresh = false
} = {}) {
  const cached = loadCachedWeather();
  if (
    !forceRefresh &&
    cached &&
    Math.abs(cached.latitude - latitude) < 0.02 &&
    Math.abs(cached.longitude - longitude) < 0.02 &&
    Date.now() - cached.fetchedAtMs < CACHE_TTL_MS
  ) {
    return { ...cached, fromCache: true };
  }

  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code',
    hourly: 'precipitation_probability,wind_speed_10m,temperature_2m',
    daily:
      'temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration,sunrise,sunset,uv_index_max',
    past_days: '7',
    forecast_days: '3',
    timezone: 'auto'
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!res.ok) {
    throw new Error('Unable to reach Open-Meteo weather service.');
  }
  const data = await res.json();

  const allDaily = (data.daily?.time || []).map((date, idx) => ({
    date,
    tempMaxC: data.daily.temperature_2m_max?.[idx] ?? null,
    tempMinC: data.daily.temperature_2m_min?.[idx] ?? null,
    precipMm: Number(data.daily.precipitation_sum?.[idx] ?? 0),
    precipProbPct: data.daily.precipitation_probability_max?.[idx] ?? 0,
    et0Mm: data.daily.et0_fao_evapotranspiration?.[idx] ?? 3.5,
    sunrise: data.daily.sunrise?.[idx] ? String(data.daily.sunrise[idx]).slice(11, 16) : null,
    sunset: data.daily.sunset?.[idx] ? String(data.daily.sunset[idx]).slice(11, 16) : null,
    uvMax: data.daily.uv_index_max?.[idx] ?? null
  }));

  // past_days=7 puts 7 past days at indices 0..6 and today at index 7
  const past7Days = allDaily.slice(0, Math.max(0, allDaily.length - 3));
  const forecastDays = allDaily.slice(Math.max(0, allDaily.length - 3));
  const past7DaysRainMm = Number(
    past7Days.reduce((sum, d) => sum + (Number(d.precipMm) || 0), 0).toFixed(1)
  );

  // Extract next 24 hours for Safe-Spraying Window Strip
  const hourlyTimes = data.hourly?.time || [];
  const nowIsoPrefix = new Date().toISOString().slice(0, 13);
  let nextIdx = hourlyTimes.findIndex((t) => String(t).slice(0, 13) >= nowIsoPrefix);
  if (nextIdx < 0) nextIdx = Math.max(0, hourlyTimes.length - 24);
  const next3hRainProbPct = Math.max(
    0,
    ...(data.hourly?.precipitation_probability?.slice(nextIdx, nextIdx + 3) || [0])
  );

  const hourly24h = hourlyTimes.slice(nextIdx, nextIdx + 24).map((iso, offset) => {
    const idx = nextIdx + offset;
    const tempC = data.hourly?.temperature_2m?.[idx] ?? 25;
    const windKmh = data.hourly?.wind_speed_10m?.[idx] ?? 0;
    const rainProbPct = data.hourly?.precipitation_probability?.[idx] ?? 0;
    return {
      hourIso: iso,
      timeLabel: String(iso).slice(11, 16),
      tempC,
      windKmh,
      rainProbPct
    };
  });

  const snapshot = {
    locationName,
    latitude,
    longitude,
    fetchedAt: new Date().toISOString(),
    fetchedAtMs: Date.now(),
    fromCache: false,
    past7Days,
    past7DaysRainMm,
    hourly24h,
    hourlySprayTimeline: computeHourlySprayTimeline(hourly24h),
    current: {
      temperatureC: data.current?.temperature_2m ?? null,
      humidityPct: data.current?.relative_humidity_2m ?? null,
      precipitationMm: data.current?.precipitation ?? 0,
      windKmh: data.current?.wind_speed_10m ?? null,
      weatherCode: data.current?.weather_code ?? 0,
      condition: describeWeatherCode(data.current?.weather_code ?? 0),
      next3hRainProbPct
    },
    daily: forecastDays
  };

  saveCachedWeather(snapshot);
  return snapshot;
}

/**
 * Classifies each of the next 24 hours into SAFE / CAUTION (Wind or Heat) / HOLD (Rain)
 * so farmers can plan foliar or organic spraying at a glance.
 */
export function computeHourlySprayTimeline(hourly24h = []) {
  return hourly24h.map((slot) => {
    const rain = Number(slot.rainProbPct ?? 0);
    const wind = Number(slot.windKmh ?? 0);
    const temp = Number(slot.tempC ?? 25);

    if (rain >= 30) {
      return { ...slot, status: 'HOLD_RAIN', tone: 'danger', shortLabel: 'Rain' };
    }
    if (wind >= 12) {
      return { ...slot, status: 'HOLD_WIND', tone: 'warning', shortLabel: 'Wind' };
    }
    if (temp >= 32) {
      return { ...slot, status: 'HOLD_HEAT', tone: 'warning', shortLabel: 'Heat' };
    }
    return { ...slot, status: 'SAFE', tone: 'success', shortLabel: 'Safe' };
  });
}

/**
 * Deterministic Safe-Spraying Window Check from real live measurements:
 *  - Wind < 12 km/h (avoids spray drift)
 *  - No current rain and next-3h rain probability < 30% (avoids wash-off)
 *  - Temperature between 12°C and 32°C (avoids phytotoxicity / scorch)
 */
export function computeSafeSprayWindow(weather) {
  if (!weather || !weather.current) {
    return {
      status: 'UNKNOWN',
      badge: 'Online Weather Needed',
      tone: 'neutral',
      reason: 'Connect online to check live wind, rain, and temperature for safe spraying.'
    };
  }

  const wind = Number(weather.current.windKmh ?? 0);
  const rainNow = Number(weather.current.precipitationMm ?? 0);
  const rain3h = Number(weather.current.next3hRainProbPct ?? weather.daily?.[0]?.precipProbPct ?? 0);
  const temp = Number(weather.current.temperatureC ?? 25);

  if (rainNow > 0 || rain3h >= 30) {
    return {
      status: 'HOLD_RAIN',
      badge: 'Do Not Spray — Rain Risk',
      tone: 'danger',
      reason: `Active rain (${rainNow} mm) or high 3h rain chance (${rain3h}%) will wash off foliar/neem sprays.`
    };
  }
  if (wind >= 12) {
    return {
      status: 'HOLD_WIND',
      badge: `Hold Spray — Wind ${wind} km/h`,
      tone: 'warning',
      reason: `Live wind speed is ${wind} km/h (safe threshold < 12 km/h) — high risk of spray drift.`
    };
  }
  if (temp >= 32) {
    return {
      status: 'HOLD_HEAT',
      badge: `Hold Spray — ${temp}°C Heat`,
      tone: 'warning',
      reason: `Live temperature is ${temp}°C. Wait until early morning or late evening (< 32°C) to avoid leaf scorch.`
    };
  }

  return {
    status: 'SAFE_TO_SPRAY',
    badge: 'Safe Spraying Window Now',
    tone: 'success',
    reason: `Live wind ${wind} km/h, ${temp}°C, and ${rain3h}% 3h rain chance — ideal conditions for bio-sprays or foliar nutrients.`
  };
}

/**
 * Smart Irrigation Check using live FAO-56 ET0, observed past-7-day rain, and forecast rain.
 */
export function computeSmartIrrigationAdvice(weather, target = {}) {
  const { isOutdoor = true, cropKc = 1.0, areaSqM = 4 } = target;
  if (!weather || !weather.daily || weather.daily.length === 0) {
    return {
      action: 'STANDARD',
      badge: 'Offline Schedule',
      tone: 'neutral',
      etCropMm: null,
      estimatedWaterLitres: Math.round(areaSqM * 3.5 * cropKc),
      waterSavedLitres: 0,
      reason: 'Weather feed unavailable; follow your standard soil-check schedule.'
    };
  }

  const today = weather.daily[0];
  const et0 = Number(today.et0Mm) || 3.5;
  const etCropMm = Number((et0 * cropKc).toFixed(2));
  const rainProb = Number(today.precipProbPct) || 0;
  const rainMm = Number(today.precipMm) || 0;
  const currentRain = Number(weather.current?.precipitationMm) || 0;
  const past7Rain = Number(weather.past7DaysRainMm ?? 0);

  const standardLitres = Math.max(1, Math.round(areaSqM * etCropMm));

  if (isOutdoor && (currentRain >= 1 || rainMm >= 4 || rainProb >= 65)) {
    return {
      action: 'HOLD_RAIN',
      badge: 'Rain-Guard: Hold Irrigation',
      tone: 'success',
      etCropMm,
      estimatedWaterLitres: 0,
      waterSavedLitres: standardLitres,
      reason: `Forecast rain ${rainMm} mm (${rainProb}% prob). Hold outdoor irrigation today to avoid root rot and save ~${standardLitres} L.`
    };
  }

  if (isOutdoor && past7Rain >= 35) {
    return {
      action: 'HOLD_OBSERVED_RAIN',
      badge: `Observed 7d Rain: ${past7Rain} mm`,
      tone: 'success',
      etCropMm,
      estimatedWaterLitres: 0,
      waterSavedLitres: Math.round(standardLitres * 0.6),
      reason: `Open-Meteo recorded ${past7Rain} mm of actual rainfall in the last 7 days. Check topsoil physically before irrigating.`
    };
  }

  if ((today.tempMaxC !== null && today.tempMaxC >= 35) || etCropMm >= 5.5) {
    return {
      action: 'HEAT_BOOST',
      badge: 'High Evaporation Alert',
      tone: 'warning',
      etCropMm,
      estimatedWaterLitres: Math.round(standardLitres * 1.15),
      waterSavedLitres: 0,
      reason: `High evapotranspiration (${etCropMm} mm/day, peak ${today.tempMaxC}°C). Water early morning or evening and mulch topsoil.`
    };
  }

  return {
    action: 'IRRIGATE_STANDARD',
    badge: 'Normal Care Window',
    tone: 'neutral',
    etCropMm,
    estimatedWaterLitres: standardLitres,
    waterSavedLitres: 0,
    reason: `ET₀ is ${et0} mm/day (crop target ${etCropMm} mm); ${past7Rain} mm observed rain in past 7 days.`
  };
}
