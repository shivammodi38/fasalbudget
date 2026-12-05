export const DEFAULT_RESERVE_RATE = 0.15;
export const MIN_RESERVE_RATE = 0.10;
export const MAX_RESERVE_RATE = 0.15;
export const DEFAULT_ACRE_INCREMENT = 0.01;

export const DEFAULT_SCENARIO_CONFIG = {
  bad: { priceMultiplier: 0.85, costMultiplier: 1.10 },
  normal: { priceMultiplier: 1.0, costMultiplier: 1.0 },
  good: { priceMultiplier: 1.10, costMultiplier: 1.0 }
};

export function roundMoney(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

export function roundAcres(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

export function clampReserveRate(rate) {
  if (!Number.isFinite(rate)) return DEFAULT_RESERVE_RATE;
  return Math.min(MAX_RESERVE_RATE, Math.max(MIN_RESERVE_RATE, rate));
}

export function floorToIncrement(value, increment = DEFAULT_ACRE_INCREMENT) {
  if (!Number.isFinite(value) || value <= 0 || !Number.isFinite(increment) || increment <= 0) {
    return 0;
  }
  const steps = Math.floor(value / increment + 1e-9);
  return roundAcres(steps * increment);
}

/**
 * Calculates protected emergency reserve and usable cultivation budget.
 */
export function calculateBudgetAllocation(totalBudget, reserveRate = DEFAULT_RESERVE_RATE) {
  const safeBudget = Number.isFinite(totalBudget) && totalBudget > 0 ? roundMoney(totalBudget) : 0;
  const safeRate = clampReserveRate(reserveRate);
  const emergencyReserve = roundMoney(safeBudget * safeRate);
  const availableCultivationBudget = roundMoney(Math.max(0, safeBudget - emergencyReserve));
  return {
    totalBudget: safeBudget,
    reserveRate: safeRate,
    emergencyReserve,
    availableCultivationBudget
  };
}

/**
 * Calculates affordable acreage rounded downward to acreIncrement (default 0.01 acre).
 * Supports fixed expenses if explicitly provided; otherwise assumes proportional per-acre costs.
 */
export function calculateAffordableAcreage({
  availableLand,
  availableCultivationBudget,
  costPerAcre,
  fixedExpenses = 0,
  acreIncrement = DEFAULT_ACRE_INCREMENT
}) {
  const safeLand = Number.isFinite(availableLand) && availableLand > 0 ? roundAcres(availableLand) : 0;
  const safeBudget = Number.isFinite(availableCultivationBudget) && availableCultivationBudget > 0 ? availableCultivationBudget : 0;
  const safeFixed = Number.isFinite(fixedExpenses) && fixedExpenses > 0 ? fixedExpenses : 0;
  const safeCost = Number.isFinite(costPerAcre) && costPerAcre > 0 ? costPerAcre : 0;

  if (safeLand <= 0 || safeBudget <= safeFixed || safeCost <= 0) {
    return {
      totalAvailableLand: safeLand,
      affordableCultivationArea: 0,
      affordableAcres: 0,
      remainingUncultivatedLand: safeLand,
      costAssumption: safeFixed > 0 ? 'fixed_plus_proportional' : 'proportional_per_acre'
    };
  }

  const budgetForArea = safeBudget - safeFixed;
  const rawArea = budgetForArea / safeCost;
  const affordableCultivationArea = floorToIncrement(rawArea, acreIncrement);
  const affordableAcres = roundAcres(Math.min(safeLand, affordableCultivationArea));
  const remainingUncultivatedLand = roundAcres(Math.max(0, safeLand - affordableAcres));

  return {
    totalAvailableLand: safeLand,
    affordableCultivationArea,
    affordableAcres,
    remainingUncultivatedLand,
    costAssumption: safeFixed > 0 ? 'fixed_plus_proportional' : 'proportional_per_acre'
  };
}

/**
 * Computes break-even selling price per quintal; returns null if production <= 0.
 */
export function calculateBreakEvenPrice(totalExpenses, sellableProductionQuintals) {
  if (
    !Number.isFinite(totalExpenses) || totalExpenses < 0 ||
    !Number.isFinite(sellableProductionQuintals) || sellableProductionQuintals <= 0
  ) {
    return null;
  }
  return roundMoney(totalExpenses / sellableProductionQuintals);
}

/**
 * Scales 7 production expense categories for a single crop & acreage,
 * ensuring the category sum equals the exact rounded total expense.
 */
export function calculateCropExpenseBreakdown(crop, allocatedAcres, customCostPerAcre = null) {
  const acres = Number.isFinite(allocatedAcres) && allocatedAcres > 0 ? allocatedAcres : 0;
  const baseBreakdown = crop?.costBreakdownPerAcre || {};
  const baseTotal = Number(crop?.estimatedCostPerAcre || 0);
  const effectiveCostPerAcre = Number.isFinite(customCostPerAcre) && customCostPerAcre >= 0
    ? customCostPerAcre
    : baseTotal;

  const keys = ['seed', 'fertiliser', 'labour', 'machinery', 'irrigation', 'transportation', 'other'];
  const scaleFactor = baseTotal > 0 ? effectiveCostPerAcre / baseTotal : 1;
  const targetTotal = Math.round(acres * effectiveCostPerAcre);

  const scaled = {};
  let runningSum = 0;
  for (const k of keys) {
    const val = Math.round((Number(baseBreakdown[k] || 0) * scaleFactor) * acres);
    scaled[k] = val;
    runningSum += val;
  }

  // Reconcile any 1-2 INR rounding difference onto 'other' (or 'labour' if other is 0)
  const diff = targetTotal - runningSum;
  if (diff !== 0) {
    if (scaled.other + diff >= 0) {
      scaled.other += diff;
    } else {
      scaled.labour = Math.max(0, scaled.labour + diff);
    }
  }

  return {
    ...scaled,
    total: targetTotal
  };
}

/**
 * Aggregates expense breakdowns across 1 or more crop allocations.
 */
export function aggregateExpenseBreakdowns(breakdowns) {
  const keys = ['seed', 'fertiliser', 'labour', 'machinery', 'irrigation', 'transportation', 'other'];
  const totals = { seed: 0, fertiliser: 0, labour: 0, machinery: 0, irrigation: 0, transportation: 0, other: 0, total: 0 };
  for (const b of breakdowns || []) {
    for (const k of keys) {
      totals[k] += Number(b?.[k] || 0);
    }
  }
  totals.total = keys.reduce((acc, k) => acc + totals[k], 0);
  return totals;
}

/**
 * Computes complete financial plan for a single crop allocation.
 */
export function calculateSingleCropFinancials({
  totalLand,
  totalBudget,
  reserveRate = DEFAULT_RESERVE_RATE,
  costPerAcre,
  expectedYieldPerAcre,
  sellingPricePerQuintal,
  fixedExpenses = 0,
  allocatedAcresOverride = null,
  acreIncrement = DEFAULT_ACRE_INCREMENT
}) {
  const budgetAlloc = calculateBudgetAllocation(totalBudget, reserveRate);
  const landAlloc = calculateAffordableAcreage({
    availableLand: totalLand,
    availableCultivationBudget: budgetAlloc.availableCultivationBudget,
    costPerAcre,
    fixedExpenses,
    acreIncrement
  });

  let cultivatedAcres = landAlloc.affordableAcres;
  if (Number.isFinite(allocatedAcresOverride) && allocatedAcresOverride >= 0) {
    cultivatedAcres = roundAcres(Math.min(landAlloc.affordableAcres, allocatedAcresOverride));
  }

  const safeCost = Number.isFinite(costPerAcre) && costPerAcre >= 0 ? costPerAcre : 0;
  const safeYield = Number.isFinite(expectedYieldPerAcre) && expectedYieldPerAcre >= 0 ? expectedYieldPerAcre : 0;
  const safePrice = Number.isFinite(sellingPricePerQuintal) && sellingPricePerQuintal >= 0 ? sellingPricePerQuintal : 0;

  const productionExpenses = roundMoney(
    cultivatedAcres > 0 ? cultivatedAcres * safeCost + (fixedExpenses > 0 ? fixedExpenses : 0) : 0
  );
  const remainingCultivationMoney = roundMoney(
    Math.max(0, budgetAlloc.availableCultivationBudget - productionExpenses)
  );
  const remainingUncultivatedLand = roundAcres(
    Math.max(0, landAlloc.totalAvailableLand - cultivatedAcres)
  );
  const estimatedProduction = roundAcres(cultivatedAcres * safeYield);
  const estimatedRevenue = roundMoney(estimatedProduction * safePrice);
  const estimatedNetProfit = roundMoney(estimatedRevenue - productionExpenses);
  const breakEvenPrice = calculateBreakEvenPrice(productionExpenses, estimatedProduction);

  return {
    ...budgetAlloc,
    totalAvailableLand: landAlloc.totalAvailableLand,
    affordableCultivationArea: landAlloc.affordableCultivationArea,
    cultivatedAcres,
    remainingUncultivatedLand,
    productionExpenses,
    remainingCultivationMoney,
    estimatedProduction,
    estimatedRevenue,
    estimatedNetProfit,
    breakEvenPrice
  };
}

/**
 * Evaluates Bad, Normal, and Good season scenarios for a list of crop allocations.
 * Each allocation: { crop, acres, costPerAcre, expectedYieldPerAcre, minYieldPerAcre, maxYieldPerAcre, sellingPricePerQuintal }
 */
export function calculateScenarios(allocations, emergencyReserve = 0, config = DEFAULT_SCENARIO_CONFIG) {
  const scenarioNames = ['bad', 'normal', 'good'];
  const output = {};

  for (const name of scenarioNames) {
    const cfg = config[name] || DEFAULT_SCENARIO_CONFIG[name];
    let totalProduction = 0;
    let totalExpenses = 0;
    let totalRevenue = 0;
    const byCrop = [];

    for (const item of allocations || []) {
      const acres = Number(item.acres || 0);
      const baseCost = Number(item.costPerAcre || 0) * acres;
      const basePrice = Number(item.sellingPricePerQuintal || 0);
      const expYld = Number(item.expectedYieldPerAcre || 0);
      const minYld = Number.isFinite(item.minYieldPerAcre) ? item.minYieldPerAcre : expYld * 0.7;
      const maxYld = Number.isFinite(item.maxYieldPerAcre) ? item.maxYieldPerAcre : expYld * 1.2;

      let yldPerAcre = expYld;
      if (name === 'bad') yldPerAcre = minYld;
      else if (name === 'good') yldPerAcre = maxYld;

      const prod = roundAcres(acres * yldPerAcre);
      const price = roundMoney(basePrice * cfg.priceMultiplier);
      const exp = roundMoney(baseCost * cfg.costMultiplier);
      const rev = roundMoney(prod * price);
      const net = roundMoney(rev - exp);

      totalProduction = roundAcres(totalProduction + prod);
      totalExpenses = roundMoney(totalExpenses + exp);
      totalRevenue = roundMoney(totalRevenue + rev);

      byCrop.push({
        cropId: item.crop?.id || item.cropId,
        acres,
        production: prod,
        sellingPrice: price,
        expenses: exp,
        revenue: rev,
        netProfit: net
      });
    }

    const netProfit = roundMoney(totalRevenue - totalExpenses);
    const lossAmount = netProfit < 0 ? Math.abs(netProfit) : 0;
    const reserveUsed = roundMoney(Math.min(emergencyReserve, lossAmount));
    const fundingShortfall = roundMoney(Math.max(0, lossAmount - emergencyReserve));

    output[name] = {
      scenario: name,
      totalProduction,
      totalExpenses,
      totalRevenue,
      netProfit,
      reserveUsed,
      fundingShortfall,
      byCrop
    };
  }

  return output;
}

/**
 * Reconciles an over-budget plan (e.g. after shopping-list price increases)
 * by computing the overspend and the reduced affordable acreage that preserves
 * the protected emergency reserve.
 */
export function reconcileOverBudgetPlan({
  availableLand,
  availableCultivationBudget,
  totalEditedExpenses,
  currentCultivatedAcres,
  acreIncrement = DEFAULT_ACRE_INCREMENT
}) {
  const safeBudget = Number.isFinite(availableCultivationBudget) && availableCultivationBudget > 0 ? availableCultivationBudget : 0;
  const safeEdited = Number.isFinite(totalEditedExpenses) && totalEditedExpenses > 0 ? roundMoney(totalEditedExpenses) : 0;
  const safeAcres = Number.isFinite(currentCultivatedAcres) && currentCultivatedAcres > 0 ? roundAcres(currentCultivatedAcres) : 0;
  const safeLand = Number.isFinite(availableLand) && availableLand > 0 ? roundAcres(availableLand) : 0;

  if (safeEdited <= safeBudget + 1e-6) {
    return {
      overBudget: false,
      overspendAmount: 0,
      effectiveCostPerAcre: safeAcres > 0 ? roundMoney(safeEdited / safeAcres) : 0,
      adjustedAcres: Math.min(safeLand, safeAcres),
      adjustedTotalCost: safeEdited,
      acreageReduction: 0
    };
  }

  const overspendAmount = roundMoney(safeEdited - safeBudget);
  const effectiveCostPerAcre = safeAcres > 0 ? safeEdited / safeAcres : 0;
  const rawAdjusted = effectiveCostPerAcre > 0 ? floorToIncrement(safeBudget / effectiveCostPerAcre, acreIncrement) : 0;
  const adjustedAcres = roundAcres(Math.min(safeLand, rawAdjusted));
  const adjustedTotalCost = roundMoney(adjustedAcres * effectiveCostPerAcre);
  const acreageReduction = roundAcres(Math.max(0, safeAcres - adjustedAcres));

  return {
    overBudget: true,
    overspendAmount,
    effectiveCostPerAcre: roundMoney(effectiveCostPerAcre),
    adjustedAcres,
    adjustedTotalCost,
    acreageReduction
  };
}

/**
 * Checks for unusually high selling price or yield inputs (e.g. kg vs quintal confusion)
 * and returns plain-language warnings without silently altering user input.
 */
export function validateUnrealisticInputs({ crop, expectedYieldPerAcre, sellingPricePerQuintal, marketPrice }) {
  const warnings = [];
  const basePrice = Number(marketPrice?.estimatedSellingPricePerQuintal ?? crop?.estimatedSellingPricePerQuintal ?? 0);
  const maxYield = Number(crop?.yieldQuintalsPerAcre?.max ?? 0);
  const cropName = crop?.names?.en || crop?.id || 'this crop';

  if (Number.isFinite(sellingPricePerQuintal) && sellingPricePerQuintal > 0) {
    if ((basePrice > 0 && sellingPricePerQuintal > basePrice * 2) || sellingPricePerQuintal > 15000) {
      warnings.push(
        `Unusually high selling price entered for ${cropName} (₹${Math.round(sellingPricePerQuintal).toLocaleString('en-IN')}/quintal). Please check that this is the rate per quintal (100 kg), not total harvest earnings.`
      );
    }
  }

  if (Number.isFinite(expectedYieldPerAcre) && expectedYieldPerAcre > 0 && maxYield > 0 && expectedYieldPerAcre > maxYield * 1.5) {
    warnings.push(
      `Unusually high yield entered for ${cropName} (${expectedYieldPerAcre} quintals/acre vs typical max ${maxYield} quintals/acre).`
    );
  }

  return warnings;
}
