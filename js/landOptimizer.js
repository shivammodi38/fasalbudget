import {
  DEFAULT_RESERVE_RATE,
  calculateBudgetAllocation,
  calculateAffordableAcreage,
  calculateBreakEvenPrice,
  calculateScenarios,
  floorToIncrement,
  roundAcres,
  roundMoney
} from './budgetEngine.js';

function getMinPlotAcres(totalLand) {
  if (!Number.isFinite(totalLand) || totalLand <= 0) return 0;
  if (totalLand < 0.25) return roundAcres(Math.max(0.01, totalLand * 0.4));
  return 0.1;
}

function buildPlanCandidate(pairAllocations, farm, budgetAlloc, marketPriceMap) {
  const items = [];
  let totalCultivatedAcres = 0;
  let totalExpenses = 0;
  let expectedRevenue = 0;
  const cautionsSet = new Set();

  for (const entry of pairAllocations) {
    const { rec, acres } = entry;
    if (acres <= 0) continue;
    const crop = rec.crop;
    const priceEntry = marketPriceMap.get(crop.id);
    const costPerAcre = Number(crop.estimatedCostPerAcre || 0);
    const expectedYield = Number(crop.yieldQuintalsPerAcre?.expected || 0);
    const minYield = Number(crop.yieldQuintalsPerAcre?.min ?? expectedYield * 0.7);
    const maxYield = Number(crop.yieldQuintalsPerAcre?.max ?? expectedYield * 1.2);
    const sellingPrice = Number(priceEntry?.estimatedSellingPricePerQuintal ?? crop.estimatedSellingPricePerQuintal ?? 0);

    const cropExpense = roundMoney(acres * costPerAcre);
    const cropProd = roundAcres(acres * expectedYield);
    const cropRev = roundMoney(cropProd * sellingPrice);
    const cropProfit = roundMoney(cropRev - cropExpense);
    const breakEven = calculateBreakEvenPrice(cropExpense, cropProd);

    totalCultivatedAcres = roundAcres(totalCultivatedAcres + acres);
    totalExpenses = roundMoney(totalExpenses + cropExpense);
    expectedRevenue = roundMoney(expectedRevenue + cropRev);

    for (const c of rec.cautions || []) cautionsSet.add(c);

    items.push({
      crop,
      marketPrice: priceEntry || null,
      acres,
      costPerAcre,
      totalCost: cropExpense,
      expectedYieldPerAcre: expectedYield,
      minYieldPerAcre: minYield,
      maxYieldPerAcre: maxYield,
      sellingPricePerQuintal: sellingPrice,
      expectedProduction: cropProd,
      expectedRevenue: cropRev,
      expectedNetProfit: cropProfit,
      breakEvenPrice: breakEven,
      mlProbability: rec.mlProbability ?? 0,
      needsCare: Boolean(rec.needsCare)
    });
  }

  const totalLand = roundAcres(Number(farm.landArea || 0));
  const remainingLand = roundAcres(Math.max(0, totalLand - totalCultivatedAcres));
  const remainingBudget = roundMoney(Math.max(0, budgetAlloc.availableCultivationBudget - totalExpenses));
  const expectedProfit = roundMoney(expectedRevenue - totalExpenses);

  const scenarios = calculateScenarios(items, budgetAlloc.emergencyReserve);
  const pessimisticProfit = scenarios.bad.netProfit;

  if (farm.water === 'unknown') {
    cautionsSet.add('Quantitative water-volume data is unavailable; compatibility uses qualitative water requirement only.');
  }

  return {
    mode: items.length > 1 ? 'multi' : 'single',
    allocations: items,
    totalLand,
    totalCultivatedAcres,
    remainingLand,
    totalBudget: budgetAlloc.totalBudget,
    emergencyReserve: budgetAlloc.emergencyReserve,
    availableCultivationBudget: budgetAlloc.availableCultivationBudget,
    totalExpenses,
    remainingBudget,
    expectedRevenue,
    expectedProfit,
    pessimisticProfit,
    scenarios,
    environmentalCautions: [...cautionsSet]
  };
}

function scorePlanCandidate(plan, goal) {
  const avgSuitability = plan.allocations.reduce((s, a) => s + a.mlProbability * a.acres, 0) /
    Math.max(0.01, plan.totalCultivatedAcres);
  const carePenalty = plan.allocations.filter((a) => a.needsCare).length * 0.08;
  const diversificationBonus = plan.mode === 'multi' ? 0.06 : 0;

  // Normalize profit & downside metrics to comparable scales
  const profitNorm = Math.max(-1, Math.min(2, plan.expectedProfit / 80000));
  const downsideNorm = Math.max(-1, Math.min(2, plan.pessimisticProfit / 50000));

  if (goal === 'less-risk') {
    return downsideNorm * 0.50 + avgSuitability * 0.30 + diversificationBonus * 1.5 - carePenalty;
  }
  if (goal === 'profit') {
    return profitNorm * 0.65 + avgSuitability * 0.25 - carePenalty * 0.5;
  }
  // balanced
  return profitNorm * 0.35 + downsideNorm * 0.25 + avgSuitability * 0.30 + diversificationBonus - carePenalty;
}

/**
 * Deterministic constrained land & budget optimiser over Phase 3 compatible crops.
 * Compares single-crop and two-crop plans without overriding agricultural constraints.
 */
export function optimizeLandAllocation({
  farm,
  compatibleRecommendations,
  marketPrices = [],
  reserveRate = DEFAULT_RESERVE_RATE
}) {
  const totalLand = Number.isFinite(farm?.landArea) && farm.landArea > 0 ? roundAcres(farm.landArea) : 0;
  const budgetAlloc = calculateBudgetAllocation(farm?.budget || 0, reserveRate);
  const marketPriceMap = new Map((marketPrices || []).map((p) => [p.cropId, p]));
  const compatible = compatibleRecommendations || [];

  if (totalLand <= 0 || budgetAlloc.availableCultivationBudget <= 0 || compatible.length === 0) {
    return {
      feasible: false,
      reason: compatible.length === 0
        ? 'No crops passed agricultural and budget constraints.'
        : 'Valid land area and budget are required to optimise land allocation.',
      bestPlan: null,
      bestSinglePlan: null,
      bestMultiPlan: null,
      allCandidatesCount: 0,
      limitationNote: 'Uses qualitative water compatibility constraints; exact irrigation volume data is not collected.'
    };
  }

  const minPlot = getMinPlotAcres(totalLand);
  const singlePlans = [];
  const multiPlans = [];

  // 1. Single-crop candidates
  for (const rec of compatible) {
    const cost = Number(rec.crop.estimatedCostPerAcre || 0);
    const landCheck = calculateAffordableAcreage({
      availableLand: totalLand,
      availableCultivationBudget: budgetAlloc.availableCultivationBudget,
      costPerAcre: cost
    });
    if (landCheck.affordableAcres >= minPlot) {
      const plan = buildPlanCandidate([{ rec, acres: landCheck.affordableAcres }], farm, budgetAlloc, marketPriceMap);
      plan.score = scorePlanCandidate(plan, farm.goal || 'balanced');
      singlePlans.push(plan);
    }
  }

  // 2. Two-crop combination candidates (bounded deterministic search)
  const topPool = compatible.slice(0, 5);
  const step = totalLand <= 1 ? 0.05 : Math.max(0.1, floorToIncrement(totalLand / 12, 0.05));

  for (let i = 0; i < topPool.length; i++) {
    for (let j = i + 1; j < topPool.length; j++) {
      const r1 = topPool[i];
      const r2 = topPool[j];
      const c1 = Number(r1.crop.estimatedCostPerAcre || 0);
      const c2 = Number(r2.crop.estimatedCostPerAcre || 0);
      if (c1 <= 0 || c2 <= 0) continue;

      const maxA1 = Math.min(totalLand - minPlot, floorToIncrement(budgetAlloc.availableCultivationBudget / c1, 0.01));
      for (let a1 = minPlot; a1 <= maxA1 + 1e-9; a1 = roundAcres(a1 + step)) {
        const remLand = roundAcres(totalLand - a1);
        const remBudget = roundMoney(budgetAlloc.availableCultivationBudget - a1 * c1);
        if (remLand < minPlot || remBudget <= 0) continue;

        const maxA2 = Math.min(remLand, floorToIncrement(remBudget / c2, 0.01));
        if (maxA2 < minPlot) continue;

        const plan = buildPlanCandidate([{ rec: r1, acres: a1 }, { rec: r2, acres: maxA2 }], farm, budgetAlloc, marketPriceMap);
        // Verify strict constraint invariants
        if (plan.totalCultivatedAcres <= totalLand + 1e-9 && plan.totalExpenses <= budgetAlloc.availableCultivationBudget + 1e-9) {
          plan.score = scorePlanCandidate(plan, farm.goal || 'balanced');
          multiPlans.push(plan);
        }
      }
    }
  }

  singlePlans.sort((a, b) => b.score - a.score);
  multiPlans.sort((a, b) => b.score - a.score);

  const bestSinglePlan = singlePlans[0] || null;
  const bestMultiPlan = multiPlans[0] || null;

  let bestPlan = bestSinglePlan;
  let combinationReason = '';

  if (bestMultiPlan && bestSinglePlan) {
    // Do not force a two-crop combination if it offers no meaningful advantage
    if (bestMultiPlan.score > bestSinglePlan.score + 0.02) {
      bestPlan = bestMultiPlan;
      combinationReason = 'Two-crop mix improves risk balance or resource utilisation under your preferences.';
    } else {
      bestPlan = bestSinglePlan;
      combinationReason = 'A single-crop plan performs as well or better than splitting into two crops.';
    }
  } else if (bestMultiPlan) {
    bestPlan = bestMultiPlan;
  } else if (!bestMultiPlan) {
    combinationReason = 'No feasible two-crop combination fits within your minimum plot size, land, and budget constraints.';
  }

  return {
    feasible: Boolean(bestPlan),
    reason: combinationReason,
    bestPlan,
    bestSinglePlan,
    bestMultiPlan,
    allCandidatesCount: singlePlans.length + multiPlans.length,
    limitationNote: 'Mathematical optimisation (not ML) using qualitative water compatibility constraints; quantitative water-volume data is unavailable.'
  };
}
