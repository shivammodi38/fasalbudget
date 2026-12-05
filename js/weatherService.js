import { getDistrictByNameOrId } from './dataService.js';

export const GEO_CACHE_KEY = 'fasalbudget_geo_cache';
export const WEATHER_CACHE_KEY = 'fasalbudget_weather_cache';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

function readCache(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeCache(key, obj) {
  try {
    localStorage.setItem(key, JSON.stringify(obj));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Validates that an Open-Meteo geocoding result is inside Bihar, India.
 */
export function isValidBiharResult(result) {
  if (!result || typeof result !== 'object') return false;
  const countryOk = result.country_code === 'IN' || (typeof result.country === 'string' && result.country.toLowerCase() === 'india');
  const adminOk = typeof result.admin1 === 'string' && result.admin1.toLowerCase().includes('bihar');
  const coordsOk = Number.isFinite(result.latitude) && Number.isFinite(result.longitude);
  return Boolean(countryOk && adminOk && coordsOk);
}

/**
 * Builds ordered search queries for a Bihar district (district name + HQ aliases).
 */
export function buildDistrictSearchQueries(districtRecord, rawName = '') {
  const candidates = [];
  if (districtRecord?.nameEn) candidates.push(districtRecord.nameEn);
  if (Array.isArray(districtRecord?.aliases)) {
    for (const a of districtRecord.aliases) {
      if (a && !candidates.includes(a)) candidates.push(a);
    }
  }
  if (rawName && !candidates.includes(rawName)) candidates.push(rawName);
  return candidates;
}

/**
 * Resolves representative district headquarters coordinates via districts.json,
 * local cache, or Open-Meteo Geocoding API. Never uses random coordinates or
 * silently substitutes another district such as Patna.
 */
export async function resolveDistrictCoordinates(districtQuery, fetchImpl = globalThis.fetch) {
  if (!districtQuery || typeof districtQuery !== 'string' || !districtQuery.trim()) {
    return { available: false, reason: 'No district selected' };
  }

  const districtRecord = await getDistrictByNameOrId(districtQuery);
  const cacheKey = districtRecord?.id || districtQuery.trim().toLowerCase();

  if (
    districtRecord?.coordinates &&
    Number.isFinite(districtRecord.coordinates.latitude) &&
    Number.isFinite(districtRecord.coordinates.longitude)
  ) {
    return {
      available: true,
      districtId: districtRecord.id,
      districtName: districtRecord.nameEn,
      latitude: districtRecord.coordinates.latitude,
      longitude: districtRecord.coordinates.longitude,
      resolvedName: districtRecord.nameEn,
      locationType: 'representative_district_hq',
      source: 'districts.json',
      districtRecord
    };
  }

  const geoCache = readCache(GEO_CACHE_KEY);
  if (geoCache[cacheKey] && Number.isFinite(geoCache[cacheKey].latitude) && Number.isFinite(geoCache[cacheKey].longitude)) {
    return {
      ...geoCache[cacheKey],
      available: true,
      fromCache: true,
      districtRecord
    };
  }

  if (typeof fetchImpl !== 'function') {
    return { available: false, reason: 'Geocoding unavailable in this environment', districtRecord };
  }

  const queries = buildDistrictSearchQueries(districtRecord, districtQuery.trim());
  for (const q of queries) {
    try {
      const url = `${GEOCODING_URL}?name=${encodeURIComponent(q)}&count=10&language=en&format=json`;
      const resp = await fetchImpl(url);
      if (!resp || !resp.ok) continue;
      const data = await resp.json();
      const match = Array.isArray(data?.results) ? data.results.find(isValidBiharResult) : null;
      if (match) {
        const resolved = {
          available: true,
          districtId: districtRecord?.id || cacheKey,
          districtName: districtRecord?.nameEn || districtQuery.trim(),
          latitude: Number(match.latitude.toFixed(4)),
          longitude: Number(match.longitude.toFixed(4)),
          resolvedName: match.name,
          locationType: 'representative_district_hq',
          source: 'Open-Meteo Geocoding API',
          cachedAt: new Date().toISOString()
        };
        geoCache[cacheKey] = resolved;
        writeCache(GEO_CACHE_KEY, geoCache);
        return { ...resolved, fromCache: false, districtRecord };
      }
    } catch {
      // Try next alias or fail gracefully below
    }
  }

  return {
    available: false,
    reason: `Could not resolve Bihar coordinates for ${districtRecord?.nameEn || districtQuery}`,
    districtRecord
  };
}

/**
 * Fetches 7-day forecast from Open-Meteo for the selected Bihar district.
 * Falls back to cached weather (labelled with timestamp) or explicit unavailable state.
 */
export async function fetchDistrictWeather(districtQuery, fetchImpl = globalThis.fetch) {
  const geo = await resolveDistrictCoordinates(districtQuery, fetchImpl);
  const cacheKey = geo.districtId || (districtQuery || '').trim().toLowerCase();
  const weatherCache = readCache(WEATHER_CACHE_KEY);

  if (!geo.available) {
    if (cacheKey && weatherCache[cacheKey]) {
      return { ...weatherCache[cacheKey], available: true, isCached: true, districtRecord: geo.districtRecord };
    }
    return {
      available: false,
      isCached: false,
      reason: geo.reason || 'Weather unavailable',
      districtRecord: geo.districtRecord || null
    };
  }

  if (typeof fetchImpl !== 'function') {
    return weatherCache[cacheKey]
      ? { ...weatherCache[cacheKey], available: true, isCached: true, districtRecord: geo.districtRecord }
      : { available: false, isCached: false, reason: 'Network fetch unavailable', geo, districtRecord: geo.districtRecord };
  }

  try {
    const url = `${FORECAST_URL}?latitude=${geo.latitude}&longitude=${geo.longitude}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia%2FKolkata&forecast_days=7`;
    const resp = await fetchImpl(url);
    if (!resp || !resp.ok) throw new Error(`HTTP ${resp?.status}`);
    const data = await resp.json();
    const daily = data?.daily;
    if (!daily || !Array.isArray(daily.time) || !Array.isArray(daily.precipitation_sum)) {
      throw new Error('Malformed Open-Meteo response');
    }

    const totalRainMm = Number(daily.precipitation_sum.reduce((s, v) => s + Number(v || 0), 0).toFixed(1));
    const maxRainDayMm = Number(Math.max(...daily.precipitation_sum.map((v) => Number(v || 0))).toFixed(1));
    const minTempC = Number(Math.min(...daily.temperature_2m_min.map((v) => Number(v || 0))).toFixed(1));
    const maxTempC = Number(Math.max(...daily.temperature_2m_max.map((v) => Number(v || 0))).toFixed(1));

    const summary = {
      available: true,
      isCached: false,
      districtName: geo.districtName,
      resolvedLocation: `${geo.resolvedName} (${geo.latitude}, ${geo.longitude})`,
      locationType: geo.locationType,
      totalRainMm,
      maxRainDayMm,
      minTempC,
      maxTempC,
      days: daily.time.map((date, idx) => ({
        date,
        rainMm: Number(daily.precipitation_sum[idx] || 0),
        minTempC: Number(daily.temperature_2m_min[idx] || 0),
        maxTempC: Number(daily.temperature_2m_max[idx] || 0)
      })),
      updatedAt: new Date().toISOString(),
      source: 'Open-Meteo 7-day Forecast'
    };

    weatherCache[cacheKey] = summary;
    writeCache(WEATHER_CACHE_KEY, weatherCache);
    return { ...summary, districtRecord: geo.districtRecord };
  } catch {
    if (cacheKey && weatherCache[cacheKey]) {
      return { ...weatherCache[cacheKey], available: true, isCached: true, districtRecord: geo.districtRecord };
    }
    return {
      available: false,
      isCached: false,
      reason: 'Live weather could not be loaded (offline or API unavailable)',
      geo,
      districtRecord: geo.districtRecord
    };
  }
}
