export const FARM_STORAGE_KEY = 'fasalbudget_farm';
export const LANG_STORAGE_KEY = 'fasalbudget_lang';
export const PLANS_STORAGE_KEY = 'fasalbudget_plans';
export const SELECTED_CROP_STORAGE_KEY = 'fasalbudget_selected_crop';
export const CURRENT_PLAN_STORAGE_KEY = 'fasalbudget_current_plan';

const VALID_SEASONS = new Set(['kharif', 'rabi', 'zaid']);
const VALID_SOILS = new Set(['sandy', 'clay', 'loamy', 'unknown']);
const VALID_WATER = new Set(['less', 'enough', 'plenty', 'unknown']);
const VALID_FLOOD = new Set(['yes', 'no', 'sometimes', 'unknown']);
const VALID_DRAINAGE = new Set(['quick', 'moderate', 'slow', 'unknown']);
const VALID_GOALS = new Set(['less-risk', 'balanced', 'profit', 'unknown']);

/**
 * Normalizes raw farmer questionnaire input without inventing missing
 * agricultural conditions. Missing/unrecognized conditions map to 'unknown'
 * (or null for numeric/district fields).
 *
 * @param {Record<string, unknown> | null | undefined} raw
 * @returns {{
 *   district: string | null,
 *   landArea: number | null,
 *   budget: number | null,
 *   season: 'kharif' | 'rabi' | 'zaid' | 'unknown',
 *   soil: 'sandy' | 'clay' | 'loamy' | 'unknown',
 *   water: 'less' | 'enough' | 'plenty' | 'unknown',
 *   flood: 'yes' | 'no' | 'sometimes' | 'unknown',
 *   drainage: 'quick' | 'moderate' | 'slow' | 'unknown',
 *   goal: 'less-risk' | 'balanced' | 'profit' | 'unknown',
 *   updatedAt: string | null
 * }}
 */
export function normalizeFarmData(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};

  const districtRaw = typeof input.district === 'string' ? input.district.trim() : '';
  const district = districtRaw.length > 0 ? districtRaw : null;

  const landRaw = input.landArea ?? input.land ?? input.areaAcres;
  const landNum = Number(landRaw);
  const landArea = Number.isFinite(landNum) && landNum > 0 ? landNum : null;

  const budgetRaw = input.budget ?? input.availableBudget;
  const budgetNum = Number(budgetRaw);
  const budget = Number.isFinite(budgetNum) && budgetNum >= 0 && budgetRaw !== '' && budgetRaw !== null && budgetRaw !== undefined
    ? budgetNum
    : null;

  const normEnum = (val, allowed, fallback = 'unknown') => {
    if (typeof val !== 'string') return fallback;
    const cleaned = val.trim().toLowerCase();
    return allowed.has(cleaned) ? cleaned : fallback;
  };

  return {
    district,
    landArea,
    budget,
    season: normEnum(input.season, VALID_SEASONS, 'unknown'),
    soil: normEnum(input.soil, VALID_SOILS, 'unknown'),
    water: normEnum(input.water, VALID_WATER, 'unknown'),
    flood: normEnum(input.flood, VALID_FLOOD, 'unknown'),
    drainage: normEnum(input.drainage, VALID_DRAINAGE, 'unknown'),
    goal: normEnum(input.goal, VALID_GOALS, 'unknown'),
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : null
  };
}

/**
 * Reads and normalizes the farmer questionnaire state from localStorage.
 * Returns null if no saved farm data exists yet.
 */
export function getFarmData() {
  try {
    const raw = localStorage.getItem(FARM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return normalizeFarmData(parsed);
  } catch {
    return null;
  }
}

/**
 * Saves normalized farmer questionnaire data to localStorage.
 */
export function saveFarmData(data) {
  const normalized = normalizeFarmData({
    ...data,
    updatedAt: new Date().toISOString()
  });
  try {
    localStorage.setItem(FARM_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota / private mode errors gracefully
  }
  return normalized;
}

export function getSavedLanguage() {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY) || 'en';
  } catch {
    return 'en';
  }
}

export function saveLanguage(lang) {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('fasalbudget:langchange', { detail: { lang } }));
  }
}

export function saveSelectedCrop(selection) {
  if (!selection || typeof selection !== 'object' || !selection.cropId) return null;
  const payload = {
    cropId: String(selection.cropId),
    recommendedAcres: selection.recommendedAcres ?? null,
    estimatedCostPerAcre: selection.estimatedCostPerAcre ?? null,
    estimatedTotalCost: selection.estimatedTotalCost ?? null,
    suitabilityTier: selection.suitabilityTier || null,
    reasons: Array.isArray(selection.reasons) ? selection.reasons : [],
    cautions: Array.isArray(selection.cautions) ? selection.cautions : [],
    selectedAt: new Date().toISOString()
  };
  try {
    localStorage.setItem(SELECTED_CROP_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
  return payload;
}

export function getSelectedCrop() {
  try {
    const raw = localStorage.getItem(SELECTED_CROP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && parsed.cropId ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCurrentPlan(plan) {
  if (!plan || typeof plan !== 'object') return null;
  const now = new Date().toISOString();
  const payload = {
    ...plan,
    planId: plan.planId || `plan_${Date.now()}`,
    createdAt: plan.createdAt || now,
    updatedAt: now
  };
  try {
    localStorage.setItem(CURRENT_PLAN_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
  return payload;
}

export function getCurrentPlan() {
  try {
    const raw = localStorage.getItem(CURRENT_PLAN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function savePlanToSavedList(plan) {
  if (!plan || typeof plan !== 'object') return [];
  try {
    const existing = JSON.parse(localStorage.getItem(PLANS_STORAGE_KEY) || '[]');
    const list = Array.isArray(existing) ? existing : [];
    const id = plan.planId || plan.id;
    const filtered = list.filter((item) => (item?.planId || item?.id) !== id);
    const updated = [plan, ...filtered].slice(0, 20);
    localStorage.setItem(PLANS_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function getSavedPlans() {
  try {
    const raw = localStorage.getItem(PLANS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((p) => p && typeof p === 'object' && (p.planId || p.id));
  } catch {
    return [];
  }
}

export function duplicateSavedPlan(planId) {
  const list = getSavedPlans();
  const original = list.find((item) => String(item?.planId || item?.id) === String(planId));
  if (!original) return list;
  const newId = `plan_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const copy = {
    ...JSON.parse(JSON.stringify(original)),
    planId: newId,
    id: newId,
    title: `${original.title || 'Farming Plan'} (Copy)`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    savedAt: new Date().toLocaleDateString('en-IN')
  };
  const updated = [copy, ...list].slice(0, 20);
  try {
    localStorage.setItem(PLANS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function deleteSavedPlan(planId) {
  try {
    const list = getSavedPlans();
    const updated = list.filter((item) => String(item?.planId || item?.id) !== String(planId));
    localStorage.setItem(PLANS_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}
