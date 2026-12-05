import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const errors = [];

function assert(condition, message) {
  if (!condition) errors.push(message);
}

function readJson(relPath) {
  const fullPath = path.join(root, relPath);
  const raw = fs.readFileSync(fullPath, 'utf8');
  return JSON.parse(raw);
}

const EXPECTED_CROPS = ['paddy', 'wheat', 'maize', 'mustard', 'lentils', 'chickpeas', 'potato', 'moong'];
const VALID_SEASONS = new Set(['kharif', 'rabi', 'zaid']);
const VALID_SOILS = new Set(['sandy', 'clay', 'loamy']);
const VALID_WATER = new Set(['low', 'medium', 'high']);

try {
  const cropsData = readJson('data/crops.json');
  const districtsData = readJson('data/districts.json');
  const pricesData = readJson('data/marketPrices.json');
  const calendarData = readJson('data/cropCalendar.json');
  const mlMeta = readJson('data/ml/dataset-metadata.json');

  // 1. Units check
  assert(cropsData.units?.currency === 'INR', 'crops.json currency must be INR');
  assert(cropsData.units?.area === 'acre', 'crops.json area must be acre');
  assert(cropsData.units?.conversionNotes?.quintalToKg === 100, 'quintalToKg must be 100');
  assert(cropsData.units?.conversionNotes?.hectareToAcres === 2.471, 'hectareToAcres must be 2.471');
  assert(pricesData.units?.quintalToKg === 100, 'marketPrices.json quintalToKg must be 100');
  assert(pricesData.units?.hectareToAcres === 2.471, 'marketPrices.json hectareToAcres must be 2.471');
  assert(pricesData.isLiveMarketPrice === false, 'marketPrices.json must declare isLiveMarketPrice: false');

  // 2. Crops checks
  const crops = cropsData.crops || [];
  assert(crops.length === 8, `Expected 8 crops, found ${crops.length}`);
  const cropIds = new Set();
  for (const crop of crops) {
    assert(!cropIds.has(crop.id), `Duplicate crop ID: ${crop.id}`);
    cropIds.add(crop.id);
    assert(EXPECTED_CROPS.includes(crop.id), `Unexpected crop ID: ${crop.id}`);

    // Names in all 5 languages
    for (const lang of ['en', 'hi', 'bho', 'mai', 'mag']) {
      assert(typeof crop.names?.[lang] === 'string' && crop.names[lang].length > 0, `${crop.id}: missing name for ${lang}`);
    }

    // Seasons, soils, water
    assert(Array.isArray(crop.supportedSeasons) && crop.supportedSeasons.length > 0, `${crop.id}: missing supportedSeasons`);
    for (const s of crop.supportedSeasons || []) {
      assert(VALID_SEASONS.has(s), `${crop.id}: invalid season '${s}'`);
    }
    assert(Array.isArray(crop.compatibleSoils) && crop.compatibleSoils.length > 0, `${crop.id}: missing compatibleSoils`);
    for (const soil of crop.compatibleSoils || []) {
      assert(VALID_SOILS.has(soil), `${crop.id}: invalid soil '${soil}'`);
    }
    assert(VALID_WATER.has(crop.waterRequirement), `${crop.id}: invalid waterRequirement '${crop.waterRequirement}'`);

    // Cost breakdown non-negative & exact sum
    const cb = crop.costBreakdownPerAcre || {};
    const costKeys = ['seed', 'fertiliser', 'labour', 'machinery', 'irrigation', 'transportation', 'other'];
    let sum = 0;
    for (const k of costKeys) {
      const val = cb[k];
      assert(typeof val === 'number' && val >= 0, `${crop.id}: invalid or negative cost '${k}' = ${val}`);
      sum += val;
    }
    assert(sum === crop.estimatedCostPerAcre, `${crop.id}: estimatedCostPerAcre (${crop.estimatedCostPerAcre}) !== sum of breakdown (${sum})`);

    // Yields: min <= expected <= max
    const y = crop.yieldQuintalsPerAcre || {};
    assert(typeof y.min === 'number' && typeof y.expected === 'number' && typeof y.max === 'number', `${crop.id}: yield values must be numbers`);
    assert(y.min <= y.expected, `${crop.id}: min yield (${y.min}) > expected yield (${y.expected})`);
    assert(y.expected <= y.max, `${crop.id}: expected yield (${y.expected}) > max yield (${y.max})`);

    // MSP & Sources
    if (crop.officialMspReference?.applicable) {
      assert(typeof crop.officialMspReference.amountPerQuintal === 'number' && crop.officialMspReference.amountPerQuintal > 0, `${crop.id}: missing MSP amount`);
      assert(typeof crop.officialMspReference.marketingSeason === 'string' && crop.officialMspReference.marketingSeason.length > 0, `${crop.id}: MSP missing marketingSeason`);
    } else {
      assert(crop.officialMspReference?.amountPerQuintal === null, `${crop.id}: non-applicable MSP should have null amount`);
    }
    assert(Array.isArray(crop.sources) && crop.sources.length > 0, `${crop.id}: missing sources`);
  }

  // 3. Districts checks
  const districts = districtsData.districts || [];
  assert(districts.length === 38, `Expected 38 Bihar districts, found ${districts.length}`);
  const distIds = new Set();
  const distNames = new Set();
  for (const d of districts) {
    assert(!distIds.has(d.id), `Duplicate district ID: ${d.id}`);
    assert(!distNames.has(d.nameEn), `Duplicate district nameEn: ${d.nameEn}`);
    distIds.add(d.id);
    distNames.add(d.nameEn);
    assert(d.coordinates && (d.coordinates.latitude === null || typeof d.coordinates.latitude === 'number'), `${d.id}: invalid latitude handling`);
    assert(d.floodVulnerability && ['high', 'medium', 'low', 'unknown'].includes(d.floodVulnerability.level), `${d.id}: invalid floodVulnerability level`);
  }

  // 4. Market prices checks
  const prices = pricesData.prices || [];
  assert(prices.length === 8, `Expected 8 marketPrices entries, found ${prices.length}`);
  const priceIds = new Set();
  for (const p of prices) {
    assert(!priceIds.has(p.cropId), `Duplicate marketPrice cropId: ${p.cropId}`);
    priceIds.add(p.cropId);
    assert(cropIds.has(p.cropId), `marketPrices unknown cropId: ${p.cropId}`);
    assert(typeof p.estimatedSellingPricePerQuintal === 'number' && p.estimatedSellingPricePerQuintal > 0, `${p.cropId}: invalid estimatedSellingPricePerQuintal`);
    if (p.officialMsp?.applicable) {
      assert(typeof p.officialMsp.marketingSeason === 'string' && p.officialMsp.marketingSeason.length > 0, `${p.cropId}: marketPrices MSP missing marketingSeason`);
    }
    const pc = p.productionCostAssumptionsPerAcre || {};
    const pcSum = ['seed', 'fertiliser', 'labour', 'machinery', 'irrigation', 'transportation', 'other'].reduce((acc, k) => acc + (pc[k] || 0), 0);
    assert(pcSum === pc.total, `${p.cropId}: productionCostAssumptionsPerAcre total (${pc.total}) !== sum (${pcSum})`);
  }

  // 5. Calendar checks
  const calendars = calendarData.calendars || [];
  for (const crop of crops) {
    for (const season of crop.supportedSeasons) {
      const found = calendars.find((c) => c.cropId === crop.id && c.season === season);
      assert(Boolean(found), `Missing cropCalendar entry for ${crop.id} (${season})`);
    }
  }

  // 6. ML metadata check
  assert(
    mlMeta.datasetStatus === 'suitable_local_training_dataset_unavailable' ||
    mlMeta.datasetStatus === 'synthetic_prototype_only_real_field_data_unavailable',
    'ML metadata must honestly report training dataset status'
  );
  const mlModel = readJson('data/ml/crop-decision-tree.json');
  assert(mlModel.isSyntheticPrototype === true && Boolean(mlModel.tree), 'ML model must be present and clearly labelled isSyntheticPrototype: true');
} catch (err) {
  errors.push(`Fatal validation error: ${err.message}`);
}

if (errors.length > 0) {
  console.error(`Dataset validation FAILED with ${errors.length} error(s):`);
  for (const e of errors) console.error(` - ${e}`);
  process.exit(1);
} else {
  console.log('Dataset validation PASSED: 8 crops, 38 Bihar districts, 8 market price entries, 11 crop-season calendars, ML metadata schema.');
}
