import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const cropsData = JSON.parse(fs.readFileSync(path.join(root, 'data/crops.json'), 'utf8'));
const crops = cropsData.crops;

const SEASONS = ['kharif', 'rabi', 'zaid'];
const SOILS = ['sandy', 'clay', 'loamy', 'unknown'];
const WATERS = ['less', 'enough', 'plenty', 'unknown'];
const FLOODS = ['yes', 'no', 'sometimes', 'unknown'];
const DRAINAGES = ['quick', 'moderate', 'slow', 'unknown'];

// Deterministic PRNG (Mulberry32) for reproducibility
function createRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Scores how compatible a crop is with a synthetic farm profile based solely
 * on documented assumptions in data/crops.json.
 */
function scoreSyntheticCompatibility(crop, sample) {
  if (!crop.supportedSeasons.includes(sample.season)) return -1000;

  let score = 10;

  // Soil match
  if (sample.soil !== 'unknown') {
    if (crop.compatibleSoils.includes(sample.soil)) score += 4;
    else score -= 4;
  }

  // Water match
  if (sample.water === 'less') {
    if (crop.waterRequirement === 'low') score += 5;
    else if (crop.waterRequirement === 'medium') score += 0;
    else score -= 8;
  } else if (sample.water === 'enough') {
    if (crop.waterRequirement === 'medium') score += 4;
    else if (crop.waterRequirement === 'low') score += 3;
    else score -= 2;
  } else if (sample.water === 'plenty') {
    if (crop.waterRequirement === 'high') score += 5;
    else if (crop.waterRequirement === 'medium') score += 3;
    else score += 1;
  }

  // Flood & waterlogging
  if (sample.flood === 'yes') {
    if (crop.floodSensitivity === 'low') score += 6;
    else if (crop.floodSensitivity === 'medium') score -= 3;
    else score -= 9;
  } else if (sample.flood === 'sometimes') {
    if (crop.floodSensitivity === 'low') score += 3;
    else if (crop.floodSensitivity === 'high') score -= 4;
  }

  // Drainage
  if (sample.drainage === 'slow') {
    if (crop.drainageRequirement === 'tolerant_of_slow') score += 5;
    else if (crop.drainageRequirement === 'moderate') score += 0;
    else score -= 6;
  } else if (sample.drainage === 'quick') {
    if (crop.drainageRequirement === 'quick') score += 3;
    else score += 1;
  }

  // Preference tie-breaker / variety in synthetic label generation
  if (crop.estimatedCostPerAcre <= 15000) score += 0.6;
  if (crop.yieldQuintalsPerAcre.expected * crop.estimatedSellingPricePerQuintal >= 40000) score += 0.4;

  return score;
}

function generateSyntheticDataset() {
  const rng = createRng(20260401);
  const samples = [];

  // Enumerate all valid combinations 2 times with slight jitter so every compatible
  // crop in a season has clean representation
  for (let rep = 0; rep < 2; rep++) {
    for (const season of SEASONS) {
      for (const soil of SOILS) {
        for (const water of WATERS) {
          for (const flood of FLOODS) {
            for (const drainage of DRAINAGES) {
              const features = { season, soil, water, flood, drainage };
              const scored = crops
                .map((c) => ({
                  id: c.id,
                  score: scoreSyntheticCompatibility(c, features) + (rng() - 0.5) * 1.2
                }))
                .filter((x) => x.score > -500)
                .sort((a, b) => b.score - a.score);

              if (scored.length > 0) {
                samples.push({ ...features, label: scored[0].id });
              }
            }
          }
        }
      }
    }
  }

  // Deterministic Fisher-Yates shuffle
  for (let i = samples.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [samples[i], samples[j]] = [samples[j], samples[i]];
  }
  return samples;
}

function giniImpurity(rows) {
  if (rows.length === 0) return 0;
  const counts = {};
  for (const r of rows) {
    counts[r.label] = (counts[r.label] || 0) + 1;
  }
  let sumSq = 0;
  for (const k of Object.keys(counts)) {
    const p = counts[k] / rows.length;
    sumSq += p * p;
  }
  return 1 - sumSq;
}

function summarizeLeaf(rows) {
  const counts = {};
  for (const r of rows) {
    counts[r.label] = (counts[r.label] || 0) + 1;
  }
  const total = rows.length;
  const probabilities = {};
  let bestClass = null;
  let bestCount = -1;
  for (const [cls, count] of Object.entries(counts)) {
    probabilities[cls] = Number((count / total).toFixed(4));
    if (count > bestCount) {
      bestCount = count;
      bestClass = cls;
    }
  }
  return {
    type: 'leaf',
    predictedClass: bestClass,
    sampleCount: total,
    probabilities
  };
}

function buildTree(rows, featureNames, depth = 0, maxDepth = 6, minSamplesSplit = 8) {
  const baseGini = giniImpurity(rows);
  if (depth >= maxDepth || rows.length < minSamplesSplit || baseGini === 0) {
    return summarizeLeaf(rows);
  }

  let bestGain = 0;
  let bestFeature = null;
  let bestValue = null;
  let bestLeft = null;
  let bestRight = null;

  for (const feat of featureNames) {
    const values = [...new Set(rows.map((r) => r[feat]))];
    for (const val of values) {
      const left = [];
      const right = [];
      for (const r of rows) {
        if (r[feat] === val) left.push(r);
        else right.push(r);
      }
      if (left.length === 0 || right.length === 0) continue;

      const weightedGini = (left.length / rows.length) * giniImpurity(left) + (right.length / rows.length) * giniImpurity(right);
      const gain = baseGini - weightedGini;
      if (gain > bestGain) {
        bestGain = gain;
        bestFeature = feat;
        bestValue = val;
        bestLeft = left;
        bestRight = right;
      }
    }
  }

  if (!bestFeature || bestGain <= 1e-6) {
    return summarizeLeaf(rows);
  }

  return {
    type: 'node',
    feature: bestFeature,
    value: bestValue,
    sampleCount: rows.length,
    left: buildTree(bestLeft, featureNames, depth + 1, maxDepth, minSamplesSplit),
    right: buildTree(bestRight, featureNames, depth + 1, maxDepth, minSamplesSplit)
  };
}

function predictTree(node, sample) {
  if (node.type === 'leaf') return node;
  if (sample[node.feature] === node.value) {
    return predictTree(node.left, sample);
  }
  return predictTree(node.right, sample);
}

const FEATURES = ['season', 'soil', 'water', 'flood', 'drainage'];
const dataset = generateSyntheticDataset();
const splitIdx = Math.floor(dataset.length * 0.8);
const trainSet = dataset.slice(0, splitIdx);
const testSet = dataset.slice(splitIdx);

const tree = buildTree(trainSet, FEATURES, 0, 6, 8);

let correct = 0;
for (const row of testSet) {
  const leaf = predictTree(tree, row);
  if (leaf.predictedClass === row.label) correct++;
}
const holdoutAccuracy = Number((correct / testSet.length).toFixed(4));

const trainingOutput = {
  schemaVersion: '1.0.0',
  isSyntheticPrototype: true,
  disclaimer: 'Synthetic training dataset generated deterministically from data/crops.json compatibility assumptions. Does NOT represent real-world Bihar field trial accuracy.',
  sampleCount: dataset.length,
  features: FEATURES,
  samples: dataset
};

const modelOutput = {
  schemaVersion: '1.0.0',
  modelType: 'CART Decision Tree Classifier',
  isSyntheticPrototype: true,
  disclaimer: 'Prototype Decision Tree trained exclusively on synthetic compatibility samples. Agricultural constraint filtering overrides model predictions when conditions conflict.',
  trainedAt: new Date().toISOString(),
  trainingSampleCount: trainSet.length,
  validationSampleCount: testSet.length,
  totalSyntheticSamples: dataset.length,
  syntheticHoldoutAccuracy: holdoutAccuracy,
  hyperparameters: {
    criterion: 'gini',
    maxDepth: 6,
    minSamplesSplit: 8
  },
  features: FEATURES,
  classes: crops.map((c) => c.id),
  tree
};

fs.writeFileSync(path.join(root, 'data/ml/synthetic-training-data.json'), JSON.stringify(trainingOutput, null, 2));
fs.writeFileSync(path.join(root, 'data/ml/crop-decision-tree.json'), JSON.stringify(modelOutput, null, 2));

console.log(`Generated ${dataset.length} synthetic samples (train=${trainSet.length}, test=${testSet.length}).`);
console.log(`Trained CART Decision Tree (maxDepth=6). Synthetic holdout accuracy: ${(holdoutAccuracy * 100).toFixed(1)}% (synthetic only).`);
