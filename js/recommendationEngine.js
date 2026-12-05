import cropDecisionTree from '../data/ml/crop-decision-tree.json' with { type: 'json' };
import { calculateAffordableAcreage, DEFAULT_ACRE_INCREMENT } from './budgetEngine.js';

const EMERGENCY_RESERVE_RATE = 0.15;

/**
 * Traverses the exported CART Decision Tree for a normalized farm profile.
 * Returns leaf class probabilities and the exact decision path.
 */
export function runDecisionTreeInference(farm, model = cropDecisionTree) {
  if (!model || !model.tree) {
    return {
      available: false,
      predictedClass: null,
      probabilities: {},
      decisionPath: [],
      error: 'Decision tree model unavailable'
    };
  }

  const features = {
    season: farm?.season || 'unknown',
    soil: farm?.soil || 'unknown',
    water: farm?.water || 'unknown',
    flood: farm?.flood || 'unknown',
    drainage: farm?.drainage || 'unknown'
  };

  let node = model.tree;
  const decisionPath = [];
  while (node && node.type === 'node') {
    const actual = features[node.feature] ?? 'unknown';
    const goLeft = actual === node.value;
    decisionPath.push(`${node.feature} ${goLeft ? '==' : '!='} ${node.value}`);
    node = goLeft ? node.left : node.right;
  }

  return {
    available: true,
    predictedClass: node?.predictedClass || null,
    probabilities: node?.probabilities || {},
    decisionPath,
    modelInfo: {
      modelType: model.modelType,
      isSyntheticPrototype: Boolean(model.isSyntheticPrototype),
      trainingSampleCount: model.trainingSampleCount,
      syntheticHoldoutAccuracy: model.syntheticHoldoutAccuracy,
      disclaimer: model.disclaimer
    }
  };
}

/**
 * Evaluates hard agricultural and financial constraints for a single crop.
 * Agricultural constraints strictly override ML predictions.
 */
export function evaluateCropConstraints(crop, farm, usableBudget) {
  const exclusions = [];
  const cautions = [];
  const reasons = [];

  // 1. Season compatibility
  if (farm.season && farm.season !== 'unknown') {
    if (!crop.supportedSeasons.includes(farm.season)) {
      exclusions.push(`Not grown in ${farm.season.charAt(0).toUpperCase() + farm.season.slice(1)} season`);
    } else {
      reasons.push(`Suitable for ${farm.season.charAt(0).toUpperCase() + farm.season.slice(1)} season`);
    }
  } else {
    cautions.push('Farming season is not specified — verify sowing window locally');
  }

  // 2. Flood sensitivity override
  if (farm.flood === 'yes') {
    if (crop.floodSensitivity === 'high') {
      exclusions.push('High flood sensitivity — unsuitable for fields that experience regular flooding');
    } else if (crop.floodSensitivity === 'low') {
      reasons.push('Tolerates wet/flood-prone conditions better than most crops');
    }
  } else if (farm.flood === 'sometimes') {
    if (crop.floodSensitivity === 'high') {
      cautions.push('Sensitive to standing floodwater — ensure field bunds/drainage');
    }
  } else if (farm.flood === 'unknown') {
    cautions.push('Flood history unknown — confirm local waterlogging risk before sowing');
  }

  // 3. Drainage compatibility
  if (farm.drainage === 'slow') {
    if (crop.drainageRequirement === 'quick' && farm.season === 'kharif') {
      exclusions.push('Requires quick drainage during monsoon; slow drainage risks crop loss');
    } else if (crop.drainageRequirement === 'quick') {
      cautions.push('Prefers well-drained soil; avoid over-irrigation');
    } else if (crop.drainageRequirement === 'tolerant_of_slow') {
      reasons.push('Tolerates slow-draining fields well');
    }
  } else if (farm.drainage === 'quick' && crop.drainageRequirement === 'quick') {
    reasons.push('Matches your well-drained field condition');
  } else if (farm.drainage === 'unknown') {
    cautions.push('Drainage condition unknown — check water runoff after rain');
  }

  // 4. Water availability override
  if (farm.water === 'less') {
    if (crop.waterRequirement === 'high') {
      exclusions.push('Needs high water/standing water — unsuitable for low water availability');
    } else if (crop.waterRequirement === 'low') {
      reasons.push('Low water requirement fits limited irrigation availability');
    } else {
      cautions.push('Needs timely supplemental irrigation; plan water sources carefully');
    }
  } else if (farm.water === 'enough' || farm.water === 'plenty') {
    reasons.push(`${crop.waterRequirementLabel} matches your water availability`);
  } else if (farm.water === 'unknown') {
    cautions.push('Water availability unknown — confirm irrigation access for critical stages');
  }

  // 5. Soil compatibility
  if (farm.soil && farm.soil !== 'unknown') {
    if (crop.compatibleSoils.includes(farm.soil)) {
      reasons.push(`Compatible with ${farm.soil} soil`);
    } else {
      cautions.push(`Best suited to ${crop.compatibleSoils.join('/')} soil (you selected ${farm.soil})`);
    }
  } else {
    cautions.push('Soil type unknown — consider a Soil Health Card test at local KVK');
  }

  // 6. Affordable acreage after protecting 15% emergency reserve (0.01-acre precision)
  const costPerAcre = Number(crop.estimatedCostPerAcre || 0);
  const landArea = Number.isFinite(farm.landArea) && farm.landArea > 0 ? farm.landArea : null;
  let recommendedAcres = null;
  let estimatedTotalCost = null;

  if (usableBudget !== null && costPerAcre > 0) {
    const minViableAcres = landArea !== null && landArea < 0.1 ? landArea : 0.05;
    const landResult = calculateAffordableAcreage({
      availableLand: landArea ?? Infinity,
      availableCultivationBudget: usableBudget,
      costPerAcre,
      acreIncrement: DEFAULT_ACRE_INCREMENT
    });
    recommendedAcres = landArea !== null ? landResult.affordableAcres : landResult.affordableCultivationArea;
    if (recommendedAcres < minViableAcres) {
      exclusions.push(
        `Minimum ${minViableAcres} acre costs ₹${Math.round(costPerAcre * minViableAcres).toLocaleString('en-IN')}, exceeding usable budget after 15% emergency reserve`
      );
      recommendedAcres = 0;
      estimatedTotalCost = 0;
    } else {
      estimatedTotalCost = Math.round(recommendedAcres * costPerAcre);
      if (landArea !== null && recommendedAcres < landArea) {
        cautions.push(`Fits ${recommendedAcres} of ${landArea} acres while protecting your 15% emergency reserve`);
      } else {
        reasons.push('Fits within your cultivation budget while keeping 15% emergency reserve');
      }
    }
  }

  return {
    compatible: exclusions.length === 0,
    exclusions,
    cautions,
    reasons,
    recommendedAcres,
    estimatedTotalCost
  };
}

/**
 * Generates explainable, constraint-checked crop recommendations for a farmer.
 */
export function recommendCrops(farmInput, crops, marketPrices = [], model = cropDecisionTree) {
  const farm = farmInput || {
    district: null,
    landArea: null,
    budget: null,
    season: 'unknown',
    soil: 'unknown',
    water: 'unknown',
    flood: 'unknown',
    drainage: 'unknown',
    goal: 'balanced'
  };

  const totalBudget = Number.isFinite(farm.budget) && farm.budget > 0 ? farm.budget : null;
  const emergencyReserve = totalBudget !== null ? Math.round(totalBudget * EMERGENCY_RESERVE_RATE) : null;
  const usableBudget = totalBudget !== null ? totalBudget - emergencyReserve : null;

  const priceMap = new Map((marketPrices || []).map((p) => [p.cropId, p]));
  const inference = runDecisionTreeInference(farm, model);

  const unknownInputs = ['season', 'soil', 'water', 'flood', 'drainage'].filter(
    (k) => !farm[k] || farm[k] === 'unknown'
  );

  const compatibleList = [];
  const excludedList = [];

  for (const crop of crops || []) {
    const check = evaluateCropConstraints(crop, farm, usableBudget);
    const priceEntry = priceMap.get(crop.id);
    const estPrice = priceEntry?.estimatedSellingPricePerQuintal ?? crop.estimatedSellingPricePerQuintal ?? 0;
    const expectedYield = crop.yieldQuintalsPerAcre?.expected ?? 0;
    const estRevenuePerAcre = Math.round(expectedYield * estPrice);
    const estNetPerAcre = estRevenuePerAcre - (crop.estimatedCostPerAcre || 0);
    const mlProb = inference.probabilities?.[crop.id] ?? 0;

    if (!check.compatible) {
      excludedList.push({
        crop,
        marketPrice: priceEntry || null,
        exclusions: check.exclusions
      });
      continue;
    }

    // Preference-aware ranking score (strictly internal for ordering compatible crops)
    const goal = farm.goal || 'balanced';
    const costScore = Math.max(0, 1 - (crop.estimatedCostPerAcre || 0) / 40000);
    const profitScore = Math.max(0, Math.min(1, estNetPerAcre / 60000));
    const mspBonus = crop.officialMspReference?.applicable ? 0.1 : 0;
    const cautionPenalty = check.cautions.length * 0.04;

    let rankScore = mlProb;
    if (goal === 'less-risk') {
      rankScore = mlProb * 0.45 + costScore * 0.4 + mspBonus - cautionPenalty;
    } else if (goal === 'profit') {
      rankScore = mlProb * 0.35 + profitScore * 0.55 - cautionPenalty;
    } else {
      rankScore = mlProb * 0.45 + costScore * 0.25 + profitScore * 0.25 + mspBonus - cautionPenalty;
    }

    const needsCare = check.cautions.length > 0;
    const acres = check.recommendedAcres;
    const estTotalRevenue = acres !== null ? Math.round(acres * estRevenuePerAcre) : null;
    const estTotalNet = estTotalRevenue !== null && check.estimatedTotalCost !== null
      ? estTotalRevenue - check.estimatedTotalCost
      : null;

    compatibleList.push({
      crop,
      marketPrice: priceEntry || null,
      suitabilityTier: needsCare ? 'Suitable with care' : 'Good match',
      needsCare,
      recommendedAcres: acres,
      estimatedTotalCost: check.estimatedTotalCost,
      estimatedRevenuePerAcre: estRevenuePerAcre,
      estimatedNetPerAcre: estNetPerAcre,
      estimatedTotalRevenue: estTotalRevenue,
      estimatedTotalNet: estTotalNet,
      reasons: check.reasons.slice(0, 3),
      cautions: check.cautions,
      mlProbability: mlProb,
      decisionPath: inference.decisionPath,
      _rankScore: rankScore
    });
  }

  compatibleList.sort((a, b) => b._rankScore - a._rankScore);

  return {
    farm,
    budgetSummary: {
      totalBudget,
      emergencyReserve,
      usableBudget,
      emergencyReserveRate: EMERGENCY_RESERVE_RATE
    },
    unknownInputs,
    inference,
    topRecommendations: compatibleList.slice(0, 3),
    allCompatible: compatibleList,
    excludedCrops: excludedList
  };
}
