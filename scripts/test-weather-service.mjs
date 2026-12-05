import {
  isValidBiharResult,
  buildDistrictSearchQueries,
  resolveDistrictCoordinates,
  fetchDistrictWeather
} from '../js/weatherService.js';
import { getDistrictByNameOrId } from '../js/dataService.js';

let passed = 0;
let failed = 0;
function check(name, cond, detail = '') {
  if (cond) {
    passed++;
    console.log(`PASS: ${name}`);
  } else {
    failed++;
    console.error(`FAIL: ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

// 1. Bihar validation
check('Validates Bihar, India result', isValidBiharResult({ country_code: 'IN', admin1: 'Bihar', latitude: 25.59, longitude: 85.13 }));
check('Rejects non-Bihar state', !isValidBiharResult({ country_code: 'IN', admin1: 'Uttar Pradesh', latitude: 26.8, longitude: 80.9 }));
check('Rejects non-India country', !isValidBiharResult({ country_code: 'NP', admin1: 'Bihar', latitude: 26.5, longitude: 85.5 }));

// 2. HQ aliases for East/West Champaran
const eastChamparan = await getDistrictByNameOrId('East Champaran');
const queries = buildDistrictSearchQueries(eastChamparan, 'East Champaran');
check('East Champaran includes Motihari HQ alias', queries.includes('East Champaran') && queries.includes('Motihari'), queries.join(', '));

// 3. Geocoding never silently substitutes Patna on failure
const failedGeo = await resolveDistrictCoordinates('Kishanganj', async () => ({ ok: false, status: 503 }));
check('Failed geocoding returns unavailable (never Patna)', failedGeo.available === false && !failedGeo.latitude);

// 4. Successful geocoding & weather fetch with mocked Open-Meteo responses
const mockFetch = async (url) => {
  if (url.includes('geocoding-api.open-meteo.com')) {
    return {
      ok: true,
      json: async () => ({
        results: [
          { name: 'Gaya', country_code: 'IN', admin1: 'Bihar', latitude: 24.7969, longitude: 85.0039 }
        ]
      })
    };
  }
  if (url.includes('api.open-meteo.com')) {
    return {
      ok: true,
      json: async () => ({
        daily: {
          time: ['2026-12-05', '2026-12-06'],
          precipitation_sum: [0.0, 2.5],
          temperature_2m_min: [12.1, 11.8],
          temperature_2m_max: [25.4, 24.9]
        }
      })
    };
  }
  return { ok: false, status: 404 };
};

const weather = await fetchDistrictWeather('Gaya', mockFetch);
check('Fetch district weather resolves Bihar HQ and aggregates 7-day forecast',
  weather.available === true &&
  weather.districtName === 'Gaya' &&
  weather.totalRainMm === 2.5 &&
  weather.minTempC === 11.8 &&
  weather.maxTempC === 25.4 &&
  Boolean(weather.updatedAt),
  JSON.stringify(weather)
);

console.log(`\nWeather Service Tests: ${passed}/${passed + failed} passed.`);
if (failed > 0) process.exit(1);
