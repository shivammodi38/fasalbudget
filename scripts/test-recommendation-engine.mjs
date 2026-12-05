import fs from 'node:fs';
import path from 'node:path';
import { recommendCrops, runDecisionTreeInference } from '../js/recommendationEngine.js';

const root = process.cwd();
const crops = JSON.parse(fs.readFileSync(path.join(root, 'data/crops.json'), 'utf8')).crops;
const prices = JSON.parse(fs.readFileSync(path.join(root, 'data/marketPrices.json'), 'utf8')).prices;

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

// 1. Rabi low-water farm
const rabiFarm = { district: 'Nalanda', landArea: 3, budget: 50000, season: 'rabi', soil: 'loamy', water: 'less', flood: 'no', drainage: 'quick', goal: 'less-risk' };
const rabiRes = recommendCrops(rabiFarm, crops, prices);
const rabiIds = rabiRes.allCompatible.map((r) => r.crop.id);
check('Rabi excludes Kharif-only paddy & moong', !rabiIds.includes('paddy') && !rabiIds.includes('moong'), `got ${rabiIds}`);
check('Rabi top recommendations <= 3', rabiRes.topRecommendations.length > 0 && rabiRes.topRecommendations.length <= 3);
check('15% emergency reserve protected (₹7,500)', rabiRes.budgetSummary.emergencyReserve === 7500 && rabiRes.budgetSummary.usableBudget === 42500);
for (const r of rabiRes.allCompatible) {
  check(`Budget & land respected for ${r.crop.id}`, r.estimatedTotalCost <= 42500 && r.recommendedAcres <= 3, `cost=${r.estimatedTotalCost}, acres=${r.recommendedAcres}`);
}

// 2. Kharif flooded field -> paddy allowed, maize excluded (high flood sensitivity)
const kharifFloodFarm = { district: 'Darbhanga', landArea: 2, budget: 60000, season: 'kharif', soil: 'clay', water: 'plenty', flood: 'yes', drainage: 'slow', goal: 'balanced' };
const kharifRes = recommendCrops(kharifFloodFarm, crops, prices);
const kharifIds = kharifRes.allCompatible.map((r) => r.crop.id);
check('Kharif flooded field keeps paddy and excludes flood-sensitive maize/moong', kharifIds.includes('paddy') && !kharifIds.includes('maize') && !kharifIds.includes('moong'), `got ${kharifIds}`);

// 3. Low budget excludes high-cost potato (₹35,000/acre -> 0.5 acre = ₹17,500; budget ₹18,000 -> usable ₹15,300 < ₹17,500)
const lowBudgetFarm = { district: 'Patna', landArea: 2, budget: 18000, season: 'rabi', soil: 'sandy', water: 'enough', flood: 'no', drainage: 'quick', goal: 'balanced' };
const lowBudgetRes = recommendCrops(lowBudgetFarm, crops, prices);
const lowBudgetIds = lowBudgetRes.allCompatible.map((r) => r.crop.id);
check('Low budget excludes unaffordable potato', !lowBudgetIds.includes('potato'), `got ${lowBudgetIds}`);

// 4. Unknown inputs handled honestly
const unknownFarm = { district: 'Gaya', landArea: 2, budget: 40000, season: 'rabi', soil: 'unknown', water: 'unknown', flood: 'unknown', drainage: 'unknown', goal: 'balanced' };
const unknownRes = recommendCrops(unknownFarm, crops, prices);
check('Unknown inputs recorded honestly', unknownRes.unknownInputs.length === 4);
check('Unknown inputs produce cautions on recommendations', unknownRes.topRecommendations[0]?.cautions.length > 0);

// 5. Preference changes ranking (less-risk vs profit in Rabi)
const riskFarm = { district: 'Patna', landArea: 3, budget: 120000, season: 'rabi', soil: 'loamy', water: 'enough', flood: 'no', drainage: 'quick', goal: 'less-risk' };
const profitFarm = { ...riskFarm, goal: 'profit' };
const riskTop = recommendCrops(riskFarm, crops, prices).topRecommendations[0]?.crop.id;
const profitTop = recommendCrops(profitFarm, crops, prices).topRecommendations[0]?.crop.id;
check('Planning preference (less-risk vs profit) influences ranking', riskTop !== profitTop, `riskTop=${riskTop}, profitTop=${profitTop}`);

// 6. Graceful fallback when model is null
const noModelInf = runDecisionTreeInference(rabiFarm, null);
const noModelRes = recommendCrops(rabiFarm, crops, prices, null);
check('Missing ML model degrades gracefully', noModelInf.available === false && noModelRes.topRecommendations.length > 0);

console.log(`\nRecommendation Engine Tests: ${passed}/${passed + failed} passed.`);
if (failed > 0) process.exit(1);
