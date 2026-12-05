import cropsDataset from '../data/crops.json' with { type: 'json' };
import districtsDataset from '../data/districts.json' with { type: 'json' };
import marketPricesDataset from '../data/marketPrices.json' with { type: 'json' };
import cropCalendarDataset from '../data/cropCalendar.json' with { type: 'json' };

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

/**
 * Loads all 8 supported Bihar crops from the local dataset.
 */
export async function loadAllCrops() {
  return clone(cropsDataset.crops || []);
}

/**
 * Retrieves a single crop object by its unique ID (e.g. 'mustard', 'paddy').
 * Returns null if not found.
 */
export async function getCropById(cropId) {
  if (!cropId || typeof cropId !== 'string') return null;
  const normalized = cropId.trim().toLowerCase();
  const found = (cropsDataset.crops || []).find((c) => c.id === normalized);
  return found ? clone(found) : null;
}

/**
 * Loads all 38 Bihar districts from the local dataset.
 */
export async function loadDistricts() {
  return clone(districtsDataset.districts || []);
}

/**
 * Retrieves a Bihar district by ID, English name, Hindi name, or alias.
 * Returns null if not found.
 */
export async function getDistrictByNameOrId(query) {
  if (!query || typeof query !== 'string') return null;
  const q = query.trim().toLowerCase();
  const found = (districtsDataset.districts || []).find((d) => {
    if (d.id.toLowerCase() === q) return true;
    if (d.nameEn.toLowerCase() === q) return true;
    if (d.nameHi === query.trim()) return true;
    return Array.isArray(d.aliases) && d.aliases.some((a) => a.toLowerCase() === q);
  });
  return found ? clone(found) : null;
}

/**
 * Retrieves production cost breakdown and total per acre for a crop.
 * Returns null if crop is not found.
 */
export async function getCropProductionCosts(cropId) {
  const crop = await getCropById(cropId);
  if (!crop) return null;
  return {
    cropId: crop.id,
    unit: 'INR per acre',
    estimatedCostPerAcre: crop.estimatedCostPerAcre ?? null,
    breakdown: clone(crop.costBreakdownPerAcre || {}),
    dataStatus: crop.dataStatus || 'illustrative'
  };
}

/**
 * Retrieves market price assumptions and official MSP reference for a crop.
 * Keeps estimated local selling price separate from official MSP.
 */
export async function getMarketPriceByCropId(cropId) {
  if (!cropId || typeof cropId !== 'string') return null;
  const normalized = cropId.trim().toLowerCase();
  const found = (marketPricesDataset.prices || []).find((p) => p.cropId === normalized);
  return found ? clone(found) : null;
}

/**
 * Loads all market price entries along with dataset disclaimer/units.
 */
export async function getAllMarketPrices() {
  return {
    isLiveMarketPrice: Boolean(marketPricesDataset.isLiveMarketPrice),
    disclaimer: marketPricesDataset.disclaimer || '',
    units: clone(marketPricesDataset.units || {}),
    prices: clone(marketPricesDataset.prices || [])
  };
}

/**
 * Retrieves cultivation calendar entries for a crop, optionally filtered by season.
 */
export async function getCropCalendar(cropId, season = null) {
  if (!cropId || typeof cropId !== 'string') return [];
  const normalizedId = cropId.trim().toLowerCase();
  const normalizedSeason = typeof season === 'string' ? season.trim().toLowerCase() : null;

  const matches = (cropCalendarDataset.calendars || []).filter((entry) => {
    if (entry.cropId !== normalizedId) return false;
    if (normalizedSeason && entry.season !== normalizedSeason) return false;
    return true;
  });

  return clone(matches);
}

/**
 * Aggregates source metadata and reliability notes across all datasets.
 */
export async function getDatasetSources() {
  return {
    crops: (cropsDataset.crops || []).map((c) => ({
      cropId: c.id,
      dataStatus: c.dataStatus,
      sources: clone(c.sources || [])
    })),
    districts: clone(districtsDataset.sources || []),
    marketPrices: {
      isLiveMarketPrice: marketPricesDataset.isLiveMarketPrice,
      disclaimer: marketPricesDataset.disclaimer,
      entries: (marketPricesDataset.prices || []).map((p) => ({
        cropId: p.cropId,
        dataReliabilityStatus: p.dataReliabilityStatus,
        lastVerifiedDate: p.lastVerifiedDate,
        priceSource: clone(p.priceSource)
      }))
    },
    cropCalendar: {
      limitations: clone(cropCalendarDataset.limitations || []),
      sources: clone(cropCalendarDataset.sources || [])
    }
  };
}

/**
 * Safely formats a value or returns an explicit unavailable label.
 */
export function formatValueOrUnavailable(value, formatter = (v) => String(v), unavailableLabel = 'Unavailable') {
  if (value === null || value === undefined || value === '' || value === 'unknown') {
    return unavailableLabel;
  }
  return formatter(value);
}
