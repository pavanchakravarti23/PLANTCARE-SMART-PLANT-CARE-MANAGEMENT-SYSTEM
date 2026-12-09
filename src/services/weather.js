/**
 * Real-time Meteorological & Software Irrigation Service (Zero-Hardware).
 * Uses Open-Meteo's free, keyless forecast & geocoding APIs including
 * FAO-56 Reference Evapotranspiration (ET0) and modeled topsoil moisture.
 */

const WEATHER_CACHE_KEY = 'plantcare_weather_cache_v1';
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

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
    // Ignore storage quota issues
  }
}

/**
 * Resolves a city/village/district query via Open-Meteo Geocoding API.
 */
export async function searchWeatherLocation(query) {
  const q = String(query || '').trim();
  if (!q) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    q
  )}&count=5&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Location lookup failed.');
  const json = await res.json();
  return (json.results || []).map((r) => ({
    name: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
    latitude: r.latitude,
    longitude: r.longitude
  }));
}

/**
 * Fetches live weather, 3-day ET0, precipitation probability, and modeled topsoil moisture.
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
    hourly: 'soil_moisture_0_to_1cm,soil_moisture_1_to_3cm',
    daily:
      'temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration',
    forecast_days: '3',
    timezone: 'auto'
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!res.ok) {
    throw new Error('Unable to reach Open-Meteo weather service.');
  }
  const data = await res.json();

  const soilSurfaceArr = data.hourly?.soil_moisture_0_to_1cm || [];
  const currentHourIdx = Math.min(new Date().getHours(), Math.max(0, soilSurfaceArr.length - 1));
  const modeledSoilMoisture =
    typeof soilSurfaceArr[currentHourIdx] === 'number'
      ? Number((soilSurfaceArr[currentHourIdx] * 100).toFixed(1))
      : null;

  const snapshot = {
    locationName,
    latitude,
    longitude,
    fetchedAt: new Date().toISOString(),
    fetchedAtMs: Date.now(),
    fromCache: false,
    current: {
      temperatureC: data.current?.temperature_2m ?? null,
      humidityPct: data.current?.relative_humidity_2m ?? null,
      precipitationMm: data.current?.precipitation ?? 0,
      windKmh: data.current?.wind_speed_10m ?? null,
      weatherCode: data.current?.weather_code ?? 0,
      condition: describeWeatherCode(data.current?.weather_code ?? 0),
      modeledSoilMoisturePct: modeledSoilMoisture
    },
    daily: (data.daily?.time || []).map((date, idx) => ({
      date,
      tempMaxC: data.daily.temperature_2m_max?.[idx] ?? null,
      tempMinC: data.daily.temperature_2m_min?.[idx] ?? null,
      precipMm: data.daily.precipitation_sum?.[idx] ?? 0,
      precipProbPct: data.daily.precipitation_probability_max?.[idx] ?? 0,
      et0Mm: data.daily.et0_fao_evapotranspiration?.[idx] ?? 3.5
    }))
  };

  saveCachedWeather(snapshot);
  return snapshot;
}

/**
 * Software-only Smart Irrigation Engine using FAO-56 Reference ET0,
 * precipitation probability, and modeled surface soil moisture.
 *
 * @param {object|null} weather
 * @param {{ isOutdoor?: boolean, cropKc?: number, areaSqM?: number }} [target]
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
  const modeledMoisture = weather.current?.modeledSoilMoisturePct;

  // 1 mm water over 1 m² = 1 Litre
  const standardLitres = Math.max(1, Math.round(areaSqM * etCropMm));

  if (isOutdoor && (currentRain >= 1 || rainMm >= 4 || rainProb >= 65)) {
    return {
      action: 'HOLD_RAIN',
      badge: 'Rain-Guard: Hold Irrigation',
      tone: 'success',
      etCropMm,
      estimatedWaterLitres: 0,
      waterSavedLitres: standardLitres,
      reason: `High rainfall likelihood (${rainProb}%, ~${rainMm} mm). Skip outdoor watering today to prevent root waterlogging and save ~${standardLitres} L.`
    };
  }

  if (isOutdoor && modeledMoisture !== null && modeledMoisture >= 36) {
    return {
      action: 'HOLD_MOIST',
      badge: 'Soil Model: Adequate Moisture',
      tone: 'success',
      etCropMm,
      estimatedWaterLitres: 0,
      waterSavedLitres: Math.round(standardLitres * 0.7),
      reason: `Modeled surface moisture is ${modeledMoisture}% (satellite/weather model estimate). Verify topsoil by hand before watering.`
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
    reason: `ET₀ is ${et0} mm/day (crop target ${etCropMm} mm). Standard morning watering window is suitable.`
  };
}
