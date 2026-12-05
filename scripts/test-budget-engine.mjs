import fs from 'node:fs';
import path from 'node:path';
import {
  calculateBudgetAllocation,
  calculateAffordableAcreage,
  calculateSingleCropFinancials,
  calculateCropExpenseBreakdown,
  aggregateExpenseBreakdowns,
  calculateBreakEvenPrice,
  calculateScenarios,
  reconcileOverBudgetPlan,
  validateUnrealisticInputs
} from '../js/budgetEngine.js';
import { recommendCrops } from '../js/recommendationEngine.js';
import { optimizeLandAllocation } from '../js/landOptimizer.js';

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

// REQUIRED CALCULATION TEST
const req = calculateSingleCropFinancials({
  totalLand: 3,
  totalBudget: 50000,
  reserveRate: 0.15,
  costPerAcre: 17000,
  expectedYieldPerAcre: 12,
  sellingPricePerQuintal: 2500
});
check('Required Test: Emergency reserve = ₹7,500', req.emergencyReserve === 7500, `got ${req.emergencyReserve}`);
check('Required Test: Available cultivation budget = ₹42,500', req.availableCultivationBudget === 42500, `got ${req.availableCultivationBudget}`);
check('Required Test: Affordable cultivation = 2.5 acres', req.cultivatedAcres === 2.5, `got ${req.cultivatedAcres}`);
check('Required Test: Cultivation expense = ₹42,500', req.productionExpenses === 42500, `got ${req.productionExpenses}`);
check('Required Test: Remaining land = 0.5 acre', req.remainingUncultivatedLand === 0.5, `got ${req.remainingUncultivatedLand}`);
check('Required Test: Expected production = 30 qtl', req.estimatedProduction === 30, `got ${req.estimatedProduction}`);
check('Required Test: Expected revenue = ₹75,000', req.estimatedRevenue === 75000, `got ${req.estimatedRevenue}`);
check('Required Test: Expected net profit = ₹32,500', req.estimatedNetProfit === 32500, `got ${req.estimatedNetProfit}`);
check('Required Test: Break-even selling price = ₹1,416.67', req.breakEvenPrice === 1416.67, `got ${req.breakEvenPrice}`);

// 1 & 2. Reserve rates (15% default, 10% adjustable, clamped)
const r15 = calculateBudgetAllocation(40000, 0.15);
const r10 = calculateBudgetAllocation(40000, 0.10);
const rClamped = calculateBudgetAllocation(40000, 0.02);
check('1. Correct 15% emergency reserve', r15.emergencyReserve === 6000 && r15.availableCultivationBudget === 34000);
check('2. Adjustable 10% emergency reserve', r10.emergencyReserve === 4000 && r10.availableCultivationBudget === 36000);
check('2b. Reserve rate clamped to >= 10%', rClamped.reserveRate === 0.10 && rClamped.emergencyReserve === 4000);

// 3 & 4. Affordable acreage & farmer owning < 0.5 acres
const smallFarmer = calculateAffordableAcreage({ availableLand: 0.35, availableCultivationBudget: 20000, costPerAcre: 15000 });
check('4. Farmer owning < 0.5 acres (0.35 ac) supported accurately', smallFarmer.affordableAcres === 0.35 && smallFarmer.remainingUncultivatedLand === 0);

// 5. Very low budget
const lowBudget = calculateAffordableAcreage({ availableLand: 3, availableCultivationBudget: 100, costPerAcre: 15000 });
check('5. Very low budget yields 0 affordable acres', lowBudget.affordableAcres === 0 && lowBudget.remainingUncultivatedLand === 3);

// 6. Zero and negative input validation
const neg = calculateSingleCropFinancials({ totalLand: -2, totalBudget: -5000, costPerAcre: 15000, expectedYieldPerAcre: 10, sellingPricePerQuintal: 2000 });
check('6. Negative inputs safely clamped to 0', neg.cultivatedAcres === 0 && neg.productionExpenses === 0 && neg.estimatedRevenue === 0);

// 7 & 8. Expenses never exceed usable budget & allocated <= land
const mustard = crops.find((c) => c.id === 'mustard');
const capped = calculateSingleCropFinancials({ totalLand: 5, totalBudget: 50000, costPerAcre: mustard.estimatedCostPerAcre, expectedYieldPerAcre: 7, sellingPricePerQuintal: 5600 });
check('7 & 8. Expenses <= usable budget and acres <= available land', capped.productionExpenses <= capped.availableCultivationBudget && capped.cultivatedAcres <= 5);

// 9. Expense category totals
const bd1 = calculateCropExpenseBreakdown(mustard, 1.37);
const sum1 = bd1.seed + bd1.fertiliser + bd1.labour + bd1.machinery + bd1.irrigation + bd1.transportation + bd1.other;
check('9. Expense category breakdown sums exactly to total', sum1 === bd1.total, `sum=${sum1}, total=${bd1.total}`);
const agg = aggregateExpenseBreakdowns([bd1, calculateCropExpenseBreakdown(crops.find((c) => c.id === 'lentils'), 0.85)]);
check('9b. Multi-crop aggregated expense total exact', agg.total === agg.seed + agg.fertiliser + agg.labour + agg.machinery + agg.irrigation + agg.transportation + agg.other);

// 14. Zero production handling
check('14. Zero production break-even returns null (no division by zero)', calculateBreakEvenPrice(15000, 0) === null);

// 15 & 16. Multi-crop optimization constraints & incompatible crop exclusion
const rabiFarm = { district: 'Nalanda', landArea: 3, budget: 50000, season: 'rabi', soil: 'loamy', water: 'less', flood: 'no', drainage: 'quick', goal: 'balanced' };
const recRes = recommendCrops(rabiFarm, crops, prices);
const optRes = optimizeLandAllocation({ farm: rabiFarm, compatibleRecommendations: recRes.allCompatible, marketPrices: prices });
check('15. Multi-crop optimizer produces feasible plan within land & budget',
  optRes.feasible &&
  optRes.bestPlan.totalCultivatedAcres <= 3 &&
  optRes.bestPlan.totalExpenses <= optRes.bestPlan.availableCultivationBudget
);
const optCropIds = (optRes.bestMultiPlan || optRes.bestPlan).allocations.map((a) => a.crop.id);
check('16. Optimizer excludes Kharif-only paddy & moong in Rabi', !optCropIds.includes('paddy') && !optCropIds.includes('moong'));

// 17. Financial scenarios
const scen = calculateScenarios([{
  crop: mustard,
  acres: 2,
  costPerAcre: 15000,
  expectedYieldPerAcre: 7,
  minYieldPerAcre: 5,
  maxYieldPerAcre: 9,
  sellingPricePerQuintal: 5600
}], 7500);
check('17. Bad < Normal < Good scenario net profits', scen.bad.netProfit < scen.normal.netProfit && scen.normal.netProfit < scen.good.netProfit);

// 20. Missing data handled gracefully
const emptyOpt = optimizeLandAllocation({ farm: { landArea: null, budget: null }, compatibleRecommendations: [], marketPrices: prices });
check('20. Missing farm data handled gracefully by optimizer', emptyOpt.feasible === false && emptyOpt.bestPlan === null);

// 21. Exact ₹960 overspend regression test (₹50,000 budget, ₹7,500 reserve, ₹42,500 usable, ₹43,460 edited)
const overspend = reconcileOverBudgetPlan({
  availableLand: 3,
  availableCultivationBudget: 42500,
  totalEditedExpenses: 43460,
  currentCultivatedAcres: 2.86
});
check('21. Exact ₹960 overspend detected & reconciled without touching ₹7,500 reserve',
  overspend.overBudget === true &&
  overspend.overspendAmount === 960 &&
  overspend.adjustedTotalCost <= 42500 &&
  overspend.adjustedAcres < 2.86 &&
  overspend.acreageReduction > 0,
  JSON.stringify(overspend)
);

// 22. Unrealistic selling price warning (e.g. ₹9,000/qtl on wheat/maize)
const highPriceWarnings = validateUnrealisticInputs({
  crop: mustard,
  expectedYieldPerAcre: 7,
  sellingPricePerQuintal: 16000
});
check('22. Unrealistic selling price triggers plain-language warning', highPriceWarnings.length > 0);

console.log(`\nFinancial Engine Tests: ${passed}/${passed + failed} passed.`);
if (failed > 0) process.exit(1);
