import {
  getFarmData,
  getSelectedCrop,
  getCurrentPlan,
  saveCurrentPlan,
  savePlanToSavedList,
  getSavedLanguage,
  saveLanguage
} from './storage.js';
import { getCropById, getMarketPriceByCropId, getCropCalendar, getDatasetSources, getDistrictByNameOrId } from './dataService.js';
import {
  DEFAULT_RESERVE_RATE,
  calculateBudgetAllocation,
  calculateAffordableAcreage,
  calculateCropExpenseBreakdown,
  aggregateExpenseBreakdowns,
  calculateBreakEvenPrice,
  calculateScenarios,
  reconcileOverBudgetPlan,
  validateUnrealisticInputs,
  roundAcres,
  roundMoney
} from './budgetEngine.js';
import { fetchDistrictWeather } from './weatherService.js';

const TRANSLATIONS = {
  en: {
    tagline: 'Plan Smart. Grow Better.',
    nav_home: 'Home',
    nav_plan: 'Make a Farm Plan',
    nav_my_plans: 'My Plans',
    m_nav_home: 'Home',
    m_nav_plan: 'Plan',
    m_nav_saved: 'Saved Plans',
    choose_lang: 'Choose your language',
    plan_heading: 'Your farming plan is ready.',
    btn_save: 'Save Plan Offline',
    btn_print: 'Print My Plan',
    sec_money: 'Section A — Your money',
    sec_land: 'Section B — Your land',
    sec_buy: 'Section C — What you need to buy',
    sec_earn: 'Section D — How much could you earn?',
    sec_change: 'Section E — What if something changes?',
    sec_rain: 'Section F — Rainfall & waterlogging readiness',
    sec_calendar: 'Section G — Sowing-to-harvest calendar',
    lbl_total_money: 'Total money available',
    lbl_money_needed: 'Money needed',
    lbl_emergency: 'Money kept for emergencies',
    lbl_remaining: 'Remaining money',
    lbl_total_land: 'Total land',
    lbl_affordable_land: 'Land you can afford to cultivate',
    lbl_est_earnings: 'Estimated earnings (Normal)',
    lbl_bad_season: 'Bad season',
    lbl_normal_season: 'Normal season',
    lbl_good_season: 'Good season'
  },
  hi: {
    tagline: 'सही योजना, बेहतर खेती।',
    nav_home: 'होम',
    nav_plan: 'खेती की योजना बनाएं',
    nav_my_plans: 'मेरी योजनाएं',
    m_nav_home: 'होम',
    m_nav_plan: 'योजना',
    m_nav_saved: 'सहेजी योजनाएं',
    choose_lang: 'अपनी भाषा चुनें',
    plan_heading: 'आपकी खेती की योजना तैयार है।',
    btn_save: 'योजना ऑफलाइन सहेजें',
    btn_print: 'योजना प्रिंट करें',
    sec_money: 'भाग क — आपका पैसा',
    sec_land: 'भाग ख — आपकी जमीन',
    sec_buy: 'भाग ग — आपको क्या खरीदना है',
    sec_earn: 'भाग घ — आप कितना कमा सकते हैं?',
    sec_change: 'भाग ङ — अगर कुछ बदल जाए तो?',
    sec_rain: 'भाग च — बारिश और जलभराव की तैयारी',
    sec_calendar: 'भाग छ — बुवाई से कटाई तक का कैलेंडर',
    lbl_total_money: 'कुल उपलब्ध पैसा',
    lbl_money_needed: 'खेती के लिए जरूरी पैसा',
    lbl_emergency: 'आपातकाल के लिए सुरक्षित पैसा',
    lbl_remaining: 'बचा हुआ पैसा',
    lbl_total_land: 'कुल जमीन',
    lbl_affordable_land: 'जितनी जमीन पर खेती संभव है',
    lbl_est_earnings: 'अनुमानित कमाई (सामान्य मौसम)',
    lbl_bad_season: 'खराब मौसम',
    lbl_normal_season: 'सामान्य मौसम',
    lbl_good_season: 'अच्छा मौसम'
  },
  bho: { tagline: 'सही योजना, बढ़िया खेती।', nav_home: 'घर', nav_plan: 'खेती के योजना बनाईं', nav_my_plans: 'हमर योजना', m_nav_home: 'घर', m_nav_plan: 'योजना', m_nav_saved: 'बचावल योजना', choose_lang: 'आपन भाषा चुनीं', plan_heading: 'रउआ खेती के योजना तैयार बा।', btn_save: 'ऑफलाइन खातिर सेव करीं', sec_money: 'भाग क — रउआ पइसा', sec_land: 'भाग ख — रउआ जमीन', sec_buy: 'भाग ग — का-का खरीदे के बा', sec_earn: 'भाग घ — केतना कमाई हो सकेला?', sec_change: 'भाग ङ — कुछ बदल जाव त का होई?', sec_rain: 'भाग च — बरखा आ पानी भरे के तैयारी', sec_calendar: 'भाग छ — बोआई से कटनी तक के कैलेंडर' },
  mai: { tagline: 'सही योजना, नीक खेती।', nav_home: 'मुख्य पन्ना', nav_plan: 'खेतीक योजना बनाउ', nav_my_plans: 'हमर योजना', m_nav_home: 'मुख्य', m_nav_plan: 'योजना', m_nav_saved: 'सहेजल योजना', choose_lang: 'अपना भाषा चुनू', plan_heading: 'अहाँक खेतीक योजना तैयार अछि।', btn_save: 'योजना ऑफलाइन सहेजू', sec_money: 'भाग क — अहाँक टाका', sec_land: 'भाग ख — अहाँक जमीन', sec_buy: 'भाग ग — की-की कीनय पड़त', sec_earn: 'भाग घ — कतेक कमाई भऽ सकैत अछि?', sec_change: 'भाग ङ — यदि किछु बदलि जाय त?', sec_rain: 'भाग च — वर्षा आ पानि जमै के तैयारी', sec_calendar: 'भाग छ — रोपनी सँ कटनी तक कैलेंडर' },
  mag: { tagline: 'सही योजना, बढ़िया खेती।', nav_home: 'घर', nav_plan: 'खेती के योजना बनावा', nav_my_plans: 'हमर योजना', m_nav_home: 'घर', m_nav_plan: 'योजना', m_nav_saved: 'राखल योजना', choose_lang: 'अपन भाषा चुना', plan_heading: 'तोहर खेती के योजना तैयार हई।', btn_save: 'ऑफलाइन ला सेव करा', sec_money: 'भाग क — तोहर पइसा', sec_land: 'भाग ख — तोहर जमीन', sec_buy: 'भाग ग — का-का खरीदे के हई', sec_earn: 'भाग घ — केतना कमाई हो सकत हे?', sec_change: 'भाग ङ — अगर कुछ बदल जाय त?', sec_rain: 'भाग च — बरसा आ पानी भरे के तैयारी', sec_calendar: 'भाग छ — बोआई से कटनी तक कैलेंडर' }
};

const fmtInr = (n) => {
  if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—';
  const rounded = Math.round(Number(n));
  return `${rounded < 0 ? '-' : ''}₹${Math.abs(rounded).toLocaleString('en-IN')}`;
};

const fmtSignedInr = (n) => {
  if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—';
  const rounded = Math.round(Number(n));
  return `${rounded >= 0 ? '+' : '-'}₹${Math.abs(rounded).toLocaleString('en-IN')}`;
};

const fmtPrice = (n) => {
  if (n === null || n === undefined || !Number.isFinite(Number(n))) return 'Unavailable';
  return `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

async function initFarmingPlan() {
  let activeLang = getSavedLanguage();
  const farm = getFarmData();
  const params = new URLSearchParams(window.location.search);
  const queryCrop = params.get('crop');
  const queryMode = params.get('mode');
  const savedCurrent = getCurrentPlan();
  const selectedCropStorage = getSelectedCrop();

  // Resolve initial allocations
  let rawAllocations = [];
  let mode = 'single';

  if (queryCrop) {
    rawAllocations = [{ cropId: queryCrop, acres: selectedCropStorage?.cropId === queryCrop ? selectedCropStorage.recommendedAcres : null }];
    mode = 'single';
  } else if (queryMode === 'combo' && savedCurrent?.allocations?.length) {
    rawAllocations = savedCurrent.allocations;
    mode = savedCurrent.mode || (rawAllocations.length > 1 ? 'multi' : 'single');
  } else if (savedCurrent?.allocations?.length) {
    rawAllocations = savedCurrent.allocations;
    mode = savedCurrent.mode || (rawAllocations.length > 1 ? 'multi' : 'single');
  } else if (selectedCropStorage?.cropId) {
    rawAllocations = [{ cropId: selectedCropStorage.cropId, acres: selectedCropStorage.recommendedAcres }];
    mode = 'single';
  }

  // Load crop & market price objects
  const resolvedItems = [];
  for (const item of rawAllocations) {
    const [crop, marketPrice] = await Promise.all([
      getCropById(item.cropId),
      getMarketPriceByCropId(item.cropId)
    ]);
    if (crop) {
      resolvedItems.push({
        crop,
        marketPrice,
        initialAcres: item.acres ?? null
      });
    }
  }

  const missingBanner = document.getElementById('plan-missing-banner');
  if (!farm || resolvedItems.length === 0) {
    missingBanner?.removeAttribute('hidden');
  }

  const baseBudget = Number.isFinite(farm?.budget) && farm.budget > 0 ? farm.budget : 50000;
  const baseLand = Number.isFinite(farm?.landArea) && farm.landArea > 0 ? farm.landArea : 3;

  function createInitialSimState() {
    return {
      totalBudget: baseBudget,
      totalLand: baseLand,
      reserveRate: DEFAULT_RESERVE_RATE,
      crops: resolvedItems.map((item) => ({
        cropId: item.crop.id,
        crop: item.crop,
        marketPrice: item.marketPrice,
        requestedAcres: item.initialAcres,
        costPerAcre: Number(item.crop.estimatedCostPerAcre || 0),
        expectedYieldPerAcre: Number(item.crop.yieldQuintalsPerAcre?.expected || 0),
        minYieldPerAcre: Number(item.crop.yieldQuintalsPerAcre?.min ?? 0),
        maxYieldPerAcre: Number(item.crop.yieldQuintalsPerAcre?.max ?? 0),
        sellingPricePerQuintal: Number(
          item.marketPrice?.estimatedSellingPricePerQuintal ?? item.crop.estimatedSellingPricePerQuintal ?? 0
        )
      })),
      customCategoryOverrides: null
    };
  }

  let simState = createInitialSimState();
  let lastComputedPlan = null;

  function computePlanState() {
    const budgetAlloc = calculateBudgetAllocation(simState.totalBudget, simState.reserveRate);
    let remainingBudgetForCrops = budgetAlloc.availableCultivationBudget;
    let remainingLandForCrops = simState.totalLand;

    const allocated = [];
    const breakdowns = [];

    // Allocate crops respecting land & usable budget (never consuming emergency reserve)
    for (let i = 0; i < simState.crops.length; i++) {
      const cState = simState.crops[i];
      const costPerAcre = Math.max(0, cState.costPerAcre);
      const maxLandAllowed = simState.crops.length === 1
        ? remainingLandForCrops
        : Math.min(remainingLandForCrops, cState.requestedAcres ?? remainingLandForCrops);

      const landRes = calculateAffordableAcreage({
        availableLand: maxLandAllowed,
        availableCultivationBudget: remainingBudgetForCrops,
        costPerAcre
      });

      const acres = landRes.affordableAcres;
      const cropCost = roundMoney(acres * costPerAcre);
      remainingBudgetForCrops = roundMoney(Math.max(0, remainingBudgetForCrops - cropCost));
      remainingLandForCrops = roundAcres(Math.max(0, remainingLandForCrops - acres));

      const bd = calculateCropExpenseBreakdown(cState.crop, acres, costPerAcre);
      breakdowns.push(bd);

      const prod = roundAcres(acres * cState.expectedYieldPerAcre);
      const rev = roundMoney(prod * cState.sellingPricePerQuintal);
      const net = roundMoney(rev - cropCost);
      const breakEven = calculateBreakEvenPrice(cropCost, prod);

      allocated.push({
        ...cState,
        acres,
        totalCost: cropCost,
        expectedProduction: prod,
        expectedRevenue: rev,
        expectedNetProfit: net,
        breakEvenPrice: breakEven
      });
    }

    const totalExpenses = simState.customCategoryOverrides
      ? Object.values(simState.customCategoryOverrides).reduce((a, b) => a + b, 0)
      : aggregateExpenseBreakdowns(breakdowns).total;

    const categoryTotals = simState.customCategoryOverrides
      ? { ...simState.customCategoryOverrides, total: totalExpenses }
      : aggregateExpenseBreakdowns(breakdowns);

    const budgetExceeded = totalExpenses > budgetAlloc.availableCultivationBudget + 1e-6;
    const totalCultivatedAcres = roundAcres(allocated.reduce((s, a) => s + a.acres, 0));
    const remainingUncultivatedLand = roundAcres(Math.max(0, simState.totalLand - totalCultivatedAcres));
    const remainingMoney = roundMoney(Math.max(0, budgetAlloc.availableCultivationBudget - totalExpenses));

    const scenarios = calculateScenarios(allocated, budgetAlloc.emergencyReserve);
    if (simState.customCategoryOverrides) {
      // Reflect custom shopping total in normal/good/bad scenarios
      const ratio = allocated.reduce((s, a) => s + a.totalCost, 0) > 0
        ? totalExpenses / allocated.reduce((s, a) => s + a.totalCost, 0)
        : 1;
      scenarios.normal.totalExpenses = roundMoney(totalExpenses);
      scenarios.normal.netProfit = roundMoney(scenarios.normal.totalRevenue - totalExpenses);
      scenarios.bad.totalExpenses = roundMoney(scenarios.bad.totalExpenses * ratio);
      scenarios.bad.netProfit = roundMoney(scenarios.bad.totalRevenue - scenarios.bad.totalExpenses);
      scenarios.good.totalExpenses = roundMoney(scenarios.good.totalExpenses * ratio);
      scenarios.good.netProfit = roundMoney(scenarios.good.totalRevenue - scenarios.good.totalExpenses);
    }

    return {
      mode: allocated.length > 1 ? 'multi' : 'single',
      budgetAlloc,
      allocated,
      categoryTotals,
      budgetExceeded,
      totalCultivatedAcres,
      remainingUncultivatedLand,
      totalExpenses,
      remainingMoney,
      scenarios
    };
  }

  function renderPlan(lang) {
    const plan = computePlanState();
    lastComputedPlan = plan;
    const { budgetAlloc, allocated, categoryTotals, totalCultivatedAcres, remainingUncultivatedLand, totalExpenses, remainingMoney, scenarios } = plan;

    // Header subtitle
    const subtitleEl = document.getElementById('plan-summary-subtitle');
    if (subtitleEl) {
      const distLabel = farm?.district ? `${farm.district} District` : 'Bihar';
      const seasonLabel = farm?.season && farm.season !== 'unknown'
        ? `${farm.season.charAt(0).toUpperCase()}${farm.season.slice(1)} Season`
        : 'Season not set';
      const cropLabel = allocated.length > 0
        ? allocated.map((a) => `${a.crop.names?.[lang] || a.crop.names?.en || a.crop.id} (${a.acres} ac)`).join(' + ')
        : 'No crop selected';
      subtitleEl.textContent = `${distLabel} • ${seasonLabel} • ${cropLabel}`;
    }

    // Section A: Budget & Land Summary
    const setTxt = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    setTxt('disp-total-money', fmtInr(budgetAlloc.totalBudget));
    setTxt('disp-needed-money', fmtInr(totalExpenses));
    setTxt('disp-emergency-money', fmtInr(budgetAlloc.emergencyReserve));
    setTxt('disp-emergency-pct', `${Math.round(budgetAlloc.reserveRate * 100)}%`);
    setTxt('disp-remaining-money', fmtInr(remainingMoney));
    setTxt('disp-total-land', `${simState.totalLand} acres`);
    setTxt('disp-affordable-land', `${totalCultivatedAcres} acres`);
    setTxt('disp-net-profit', fmtSignedInr(scenarios.normal.netProfit));

    const totalB = Math.max(1, budgetAlloc.totalBudget);
    const pFarm = Math.min(100, Math.round((totalExpenses / totalB) * 100));
    const pEmerg = Math.round(budgetAlloc.reserveRate * 100);
    const pRem = Math.max(0, 100 - pFarm - pEmerg);
    const barF = document.getElementById('bar-farming');
    const barE = document.getElementById('bar-emergency');
    const barR = document.getElementById('bar-remaining');
    if (barF) { barF.style.width = `${pFarm}%`; barF.textContent = pFarm >= 8 ? `${pFarm}%` : ''; }
    if (barE) { barE.style.width = `${pEmerg}%`; barE.textContent = `${pEmerg}%`; }
    if (barR) { barR.style.width = `${pRem}%`; barR.textContent = pRem >= 8 ? `${pRem}%` : ''; }

    // Section B: Dynamic Farmland Visualisation
    const landGridEl = document.getElementById('land-visual-grid');
    if (landGridEl) {
      const totalL = Math.max(0.01, simState.totalLand);
      const plotsHtml = allocated.map((a, idx) => {
        const pct = Math.round((a.acres / totalL) * 100);
        const name = a.crop.names?.[lang] || a.crop.names?.en || a.crop.id;
        const styleClass = idx === 0
          ? 'bg-harvest-container border-2 border-harvest-yellow text-on-harvest-container'
          : 'bg-primary-container border-2 border-primary text-on-primary-container';
        const flexBasis = Math.max(18, pct);
        return `
          <div style="flex: ${flexBasis} 1 160px;" class="${styleClass} rounded-xl p-5 flex flex-col justify-between min-h-[130px]">
            <span class="font-label text-label-md">Plot ${idx + 1} (${pct}% of land)</span>
            <div>
              <p class="font-headline text-headline-md">${name}</p>
              <p class="font-title text-title-lg tabular-nums">${a.acres} acres</p>
            </div>
          </div>
        `;
      });

      if (remainingUncultivatedLand > 0) {
        const remPct = Math.round((remainingUncultivatedLand / totalL) * 100);
        plotsHtml.push(`
          <div style="flex: ${Math.max(15, remPct)} 1 140px;" class="bg-surface border-2 border-dashed border-outline rounded-xl p-5 flex flex-col justify-between min-h-[130px]">
            <span class="font-label text-label-md text-on-surface-variant">Unplanted (${remPct}%)</span>
            <div>
              <p class="font-title text-title-md text-on-surface">Remaining</p>
              <p class="font-title text-title-lg text-on-surface tabular-nums">${remainingUncultivatedLand} acres</p>
            </div>
          </div>
        `);
      }

      landGridEl.innerHTML = plotsHtml.join('');
    }

    const landAdviceEl = document.getElementById('land-advice-text');
    if (landAdviceEl) {
      if (remainingUncultivatedLand > 0) {
        landAdviceEl.innerHTML = `<strong>Why leave ${remainingUncultivatedLand} acres unplanted?</strong> Cultivating ${totalCultivatedAcres} acres with full seeds, fertiliser, and irrigation protects your ${fmtInr(budgetAlloc.emergencyReserve)} emergency reserve instead of stretching limited money across all ${simState.totalLand} acres.`;
      } else {
        landAdviceEl.innerHTML = `<strong>Full plot utilised:</strong> All ${simState.totalLand} acres fit comfortably within your ${fmtInr(budgetAlloc.availableCultivationBudget)} usable budget while keeping ${fmtInr(budgetAlloc.emergencyReserve)} safe.`;
      }
    }

    // Section C: Expense Breakdown & Agricultural Shopping List
    const shopListEl = document.getElementById('shopping-list');
    if (shopListEl) {
      const seedDetails = allocated.map((a) => {
        const sr = a.crop.seedRateKgPerAcre?.typical;
        const name = a.crop.names?.[lang] || a.crop.names?.en || a.crop.id;
        return sr ? `${name}: ~${roundAcres(sr * a.acres)} kg` : `${name}: verify seed rate`;
      }).join(' • ');

      const categories = [
        { key: 'seed', icon: 'spa', label: 'Seeds', note: seedDetails || 'Certified seed' },
        { key: 'fertiliser', icon: 'compost', label: 'Fertilisers', note: 'Cost estimate only — confirm doses with Soil Health Card / local KVK' },
        { key: 'labour', icon: 'groups', label: 'Labour', note: 'Land prep, sowing, weeding & harvesting' },
        { key: 'machinery', icon: 'agriculture', label: 'Machinery', note: 'Ploughing, sowing & threshing' },
        { key: 'irrigation', icon: 'water_drop', label: 'Irrigation', note: 'Pump / canal water charges' },
        { key: 'transportation', icon: 'local_shipping', label: 'Transportation', note: 'Transport of inputs & harvest to mandi' },
        { key: 'other', icon: 'inventory_2', label: 'Other expenses', note: 'Sacks, storage & misc. farm costs' }
      ];

      shopListEl.innerHTML = categories.map((cat) => `
        <div class="bg-surface border border-outline-variant rounded-lg p-4 flex items-center justify-between gap-4">
          <div class="flex items-center gap-3 min-w-0">
            <span class="w-11 h-11 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center shrink-0"><span class="material-symbols-outlined text-2xl" aria-hidden="true">${cat.icon}</span></span>
            <div class="min-w-0">
              <p class="font-title text-title-md">${cat.label}</p>
              <p class="font-body text-body-md text-on-surface-variant">${cat.note}</p>
            </div>
          </div>
          <label class="flex items-center gap-1 font-title text-title-md tabular-nums shrink-0">₹<input type="number" min="0" step="100" data-cat-key="${cat.key}" value="${categoryTotals[cat.key]}" class="shop-cost w-24 px-2 py-1.5 rounded border border-outline-variant bg-surface-card text-right tabular-nums"></label>
        </div>
      `).join('');

      shopListEl.querySelectorAll('.shop-cost').forEach((inp) => {
        inp.addEventListener('input', () => {
          const overrides = {};
          shopListEl.querySelectorAll('.shop-cost').forEach((el) => {
            overrides[el.getAttribute('data-cat-key')] = Math.max(0, Number(el.value || 0));
          });
          simState.customCategoryOverrides = overrides;
          renderPlan(activeLang);
        });
      });
    }

    setTxt('shopping-total', fmtInr(totalExpenses));
    const budgetWarnEl = document.getElementById('shopping-budget-warning');
    const applyBtn = document.getElementById('apply-sim-btn');
    const saveBtn = document.getElementById('save-offline-btn');
    if (budgetWarnEl) {
      if (plan.budgetExceeded) {
        const rec = reconcileOverBudgetPlan({
          availableLand: simState.totalLand,
          availableCultivationBudget: budgetAlloc.availableCultivationBudget,
          totalEditedExpenses: totalExpenses,
          currentCultivatedAcres: totalCultivatedAcres
        });
        budgetWarnEl.innerHTML = `
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span><strong>Over usable budget by ${fmtInr(rec.overspendAmount)}:</strong> Total expenses (${fmtInr(totalExpenses)}) exceed your ${fmtInr(budgetAlloc.availableCultivationBudget)} cultivation budget. Your ${fmtInr(budgetAlloc.emergencyReserve)} emergency reserve cannot be consumed. Reduce expenses or adjust acreage to ${rec.adjustedAcres} acres.</span>
            <button id="auto-adjust-acres-btn" type="button" class="inline-flex items-center justify-center min-h-10 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md shrink-0">Adjust Acreage (${rec.adjustedAcres} ac)</button>
          </div>
        `;
        budgetWarnEl.removeAttribute('hidden');
        document.getElementById('auto-adjust-acres-btn')?.addEventListener('click', () => {
          const factor = totalCultivatedAcres > 0 ? rec.adjustedAcres / totalCultivatedAcres : 0;
          const totalBaseCost = allocated.reduce((s, a) => s + a.totalCost, 0);
          const costScale = totalBaseCost > 0 ? totalExpenses / totalBaseCost : 1;
          simState.crops.forEach((c, idx) => {
            const curAcres = allocated[idx]?.acres || 0;
            c.costPerAcre = Math.round(c.costPerAcre * costScale);
            c.requestedAcres = roundAcres(curAcres * factor);
          });
          simState.customCategoryOverrides = null;
          renderSimulatorInputs();
          renderPlan(activeLang);
        });
      } else {
        budgetWarnEl.setAttribute('hidden', '');
        budgetWarnEl.innerHTML = '';
      }
    }
    if (applyBtn) {
      applyBtn.disabled = plan.budgetExceeded;
      applyBtn.classList.toggle('opacity-50', plan.budgetExceeded);
      applyBtn.classList.toggle('cursor-not-allowed', plan.budgetExceeded);
    }
    if (saveBtn) {
      saveBtn.disabled = plan.budgetExceeded;
      saveBtn.classList.toggle('opacity-50', plan.budgetExceeded);
      saveBtn.classList.toggle('cursor-not-allowed', plan.budgetExceeded);
    }

    // Unrealistic value warnings (e.g. kg vs quintal price confusion)
    const simWarnEl = document.getElementById('sim-validation-warnings');
    if (simWarnEl) {
      const allWarnings = simState.crops.flatMap((c) => validateUnrealisticInputs(c));
      if (allWarnings.length > 0) {
        simWarnEl.innerHTML = allWarnings.map((w) => `<p>${w}</p>`).join('');
        simWarnEl.removeAttribute('hidden');
      } else {
        simWarnEl.setAttribute('hidden', '');
        simWarnEl.innerHTML = '';
      }
    }

    // Section D: Three Financial Scenarios + Break-Even + MSP
    const scenariosGridEl = document.getElementById('scenarios-grid');
    if (scenariosGridEl) {
      const bad = scenarios.bad;
      const norm = scenarios.normal;
      const good = scenarios.good;

      const badNote = bad.netProfit < 0
        ? (bad.fundingShortfall > 0
          ? `Loss of ${fmtInr(Math.abs(bad.netProfit))}: uses all ${fmtInr(bad.reserveUsed)} emergency reserve, leaving a ${fmtInr(bad.fundingShortfall)} shortfall.`
          : `Loss covered by ${fmtInr(bad.reserveUsed)} from your ${fmtInr(budgetAlloc.emergencyReserve)} emergency reserve.`)
        : `Even in a bad season, estimated net return stays positive.`;

      scenariosGridEl.innerHTML = `
        <article class="bg-error-container border-2 border-warning-red rounded-xl p-6 flex flex-col gap-2">
          <div class="flex items-center justify-between">
            <span data-i18n="lbl_bad_season" class="font-title text-title-lg text-on-error-container">Bad season</span>
            <span class="material-symbols-outlined text-on-error-container text-2xl" aria-hidden="true">thunderstorm</span>
          </div>
          <p class="font-headline text-headline-md text-on-error-container tabular-nums">${fmtSignedInr(bad.netProfit)}</p>
          <p class="font-body text-body-md text-on-error-container">Prod: ${bad.totalProduction} qtl • Rev: ${fmtInr(bad.totalRevenue)} • Exp: ${fmtInr(bad.totalExpenses)}</p>
          <p class="font-body text-body-md text-on-error-container">${badNote}</p>
        </article>
        <article class="bg-harvest-container border-2 border-harvest-yellow rounded-xl p-6 flex flex-col gap-2">
          <div class="flex items-center justify-between">
            <span data-i18n="lbl_normal_season" class="font-title text-title-lg text-on-harvest-container">Normal season</span>
            <span class="material-symbols-outlined text-on-harvest-container text-2xl" aria-hidden="true">wb_sunny</span>
          </div>
          <p class="font-headline text-headline-md text-on-harvest-container tabular-nums">${fmtSignedInr(norm.netProfit)}</p>
          <p class="font-body text-body-md text-on-harvest-container">Prod: ${norm.totalProduction} qtl • Rev: ${fmtInr(norm.totalRevenue)} • Exp: ${fmtInr(norm.totalExpenses)}</p>
          <p class="font-body text-body-md text-on-harvest-container">Illustrative projection based on expected yield &amp; local price assumptions.</p>
        </article>
        <article class="bg-primary-container border-2 border-primary rounded-xl p-6 flex flex-col gap-2">
          <div class="flex items-center justify-between">
            <span data-i18n="lbl_good_season" class="font-title text-title-lg text-on-primary-container">Good season</span>
            <span class="material-symbols-outlined text-on-primary-container text-2xl" aria-hidden="true">verified</span>
          </div>
          <p class="font-headline text-headline-md text-on-primary-container tabular-nums">${fmtSignedInr(good.netProfit)}</p>
          <p class="font-body text-body-md text-on-primary-container">Prod: ${good.totalProduction} qtl • Rev: ${fmtInr(good.totalRevenue)} • Exp: ${fmtInr(good.totalExpenses)}</p>
          <p class="font-body text-body-md text-on-primary-container">Higher yield &amp; favourable mandi prices (not guaranteed).</p>
        </article>
      `;
    }

    const breakevenEl = document.getElementById('breakeven-container');
    if (breakevenEl) {
      breakevenEl.innerHTML = allocated.map((a) => {
        const name = a.crop.names?.[lang] || a.crop.names?.en || a.crop.id;
        const msp = a.marketPrice?.officialMsp || a.crop.officialMspReference;
        const mspText = msp?.applicable && msp.amountPerQuintal
          ? `Official MSP: ${fmtInr(msp.amountPerQuintal)}/qtl (${msp.marketingSeason}) — not a guaranteed local price`
          : 'Official MSP: Not applicable';
        return `
          <div class="bg-surface border border-outline-variant rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p class="font-title text-title-md text-on-surface">${name}: Minimum selling price needed to recover your farming expenses</p>
              <p class="font-body text-body-md text-on-surface-variant">${mspText}</p>
            </div>
            <span class="font-headline text-headline-md text-primary tabular-nums shrink-0">${fmtPrice(a.breakEvenPrice)} / quintal</span>
          </div>
        `;
      }).join('');
    }

    // Section E: What-If Simulator live summary
    setTxt('calc-result', fmtSignedInr(scenarios.normal.netProfit));
    setTxt('calc-reserve', `Protected emergency reserve: ${fmtInr(budgetAlloc.emergencyReserve)} (${Math.round(budgetAlloc.reserveRate * 100)}%)`);
    setTxt('calc-summary-line', `Cultivating ${totalCultivatedAcres} of ${simState.totalLand} acres • Usable budget: ${fmtInr(budgetAlloc.availableCultivationBudget)} • Expenses: ${fmtInr(totalExpenses)}`);
  }

  function renderSimulatorInputs() {
    const moneyInp = document.getElementById('calc-money');
    const reserveInp = document.getElementById('calc-reserve-pct');
    if (moneyInp) moneyInp.value = simState.totalBudget;
    if (reserveInp) reserveInp.value = Math.round(simState.reserveRate * 100);

    const cropControlsEl = document.getElementById('sim-crop-controls');
    if (cropControlsEl) {
      cropControlsEl.innerHTML = simState.crops.map((c, idx) => {
        const name = c.crop.names?.[activeLang] || c.crop.names?.en || c.crop.id;
        return `
          <div class="bg-surface border border-outline-variant rounded-lg p-4 flex flex-col gap-3">
            <p class="font-title text-title-md text-on-surface">${name} Assumptions</p>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label class="flex flex-col gap-1">
                <span class="font-label text-label-md text-on-surface-variant">Expense per acre (₹)</span>
                <input type="number" min="0" step="500" data-sim-idx="${idx}" data-sim-field="costPerAcre" value="${c.costPerAcre}" class="sim-crop-input min-h-12 px-3 py-2 rounded border-2 border-outline-variant bg-surface-card font-title text-title-md tabular-nums">
              </label>
              <label class="flex flex-col gap-1">
                <span class="font-label text-label-md text-on-surface-variant">Expected yield (qtl/acre)</span>
                <input type="number" min="0" step="0.5" data-sim-idx="${idx}" data-sim-field="expectedYieldPerAcre" value="${c.expectedYieldPerAcre}" class="sim-crop-input min-h-12 px-3 py-2 rounded border-2 border-outline-variant bg-surface-card font-title text-title-md tabular-nums">
              </label>
              <label class="flex flex-col gap-1">
                <span class="font-label text-label-md text-on-surface-variant">Expected price (₹/quintal)</span>
                <input type="number" min="0" step="50" data-sim-idx="${idx}" data-sim-field="sellingPricePerQuintal" value="${c.sellingPricePerQuintal}" class="sim-crop-input min-h-12 px-3 py-2 rounded border-2 border-outline-variant bg-surface-card font-title text-title-md tabular-nums">
              </label>
            </div>
          </div>
        `;
      }).join('');

      cropControlsEl.querySelectorAll('.sim-crop-input').forEach((inp) => {
        inp.addEventListener('input', () => {
          const idx = Number(inp.getAttribute('data-sim-idx'));
          const field = inp.getAttribute('data-sim-field');
          simState.crops[idx][field] = Math.max(0, Number(inp.value || 0));
          simState.customCategoryOverrides = null;
          renderPlan(activeLang);
        });
      });
    }
  }

  // Simulator top-level controls
  const moneyInp = document.getElementById('calc-money');
  const reserveInp = document.getElementById('calc-reserve-pct');
  moneyInp?.addEventListener('input', () => {
    simState.totalBudget = Math.max(0, Number(moneyInp.value || 0));
    renderPlan(activeLang);
  });
  reserveInp?.addEventListener('input', () => {
    const pct = Math.min(15, Math.max(10, Number(reserveInp.value || 15)));
    simState.reserveRate = pct / 100;
    renderPlan(activeLang);
  });

  document.getElementById('reset-sim-btn')?.addEventListener('click', () => {
    simState = createInitialSimState();
    renderSimulatorInputs();
    renderPlan(activeLang);
  });

  async function persistCurrentPlanRecord(saveToOfflineList = false) {
    if (!lastComputedPlan) return null;
    const sources = await getDatasetSources();
    const record = saveCurrentPlan({
      mode: lastComputedPlan.mode,
      farm: {
        district: farm?.district || null,
        landArea: simState.totalLand,
        budget: simState.totalBudget,
        season: farm?.season || 'unknown',
        soil: farm?.soil || 'unknown',
        water: farm?.water || 'unknown',
        flood: farm?.flood || 'unknown',
        drainage: farm?.drainage || 'unknown',
        goal: farm?.goal || 'balanced'
      },
      selectedCrops: lastComputedPlan.allocated.map((a) => a.crop.id),
      allocations: lastComputedPlan.allocated.map((a) => ({
        cropId: a.crop.id,
        acres: a.acres,
        costPerAcre: a.costPerAcre,
        expectedYieldPerAcre: a.expectedYieldPerAcre,
        sellingPricePerQuintal: a.sellingPricePerQuintal,
        breakEvenPrice: a.breakEvenPrice
      })),
      planningPreference: farm?.goal || 'balanced',
      emergencyReserve: lastComputedPlan.budgetAlloc.emergencyReserve,
      reserveRate: lastComputedPlan.budgetAlloc.reserveRate,
      expenseBreakdown: lastComputedPlan.categoryTotals,
      scenarios: lastComputedPlan.scenarios,
      dataSources: {
        cropsVerifiedMsp: sources.marketPrices.entries.filter((e) => lastComputedPlan.allocated.some((a) => a.crop.id === e.cropId))
      }
    });

    if (saveToOfflineList && record) {
      const cropSummary = lastComputedPlan.allocated
        .map((a) => `${a.crop.names?.en || a.crop.id} (${a.acres} ac)`)
        .join(' + ');
      savePlanToSavedList({
        ...record,
        id: record.planId,
        title: `${farm?.season ? farm.season.toUpperCase() : 'Farm'} Plan — ${farm?.district || 'Bihar'} (${simState.totalLand} acres)`,
        crops: cropSummary,
        budget: fmtInr(simState.totalBudget),
        reserve: fmtInr(lastComputedPlan.budgetAlloc.emergencyReserve),
        savedAt: new Date().toLocaleDateString('en-IN')
      });
    }
    return record;
  }

  document.getElementById('apply-sim-btn')?.addEventListener('click', async () => {
    if (lastComputedPlan?.budgetExceeded) return;
    await persistCurrentPlanRecord(false);
    const statusEl = document.getElementById('sim-status-msg');
    if (statusEl) {
      statusEl.textContent = 'Changes applied to your current plan.';
      statusEl.removeAttribute('hidden');
    }
  });

  document.getElementById('save-offline-btn')?.addEventListener('click', async () => {
    if (lastComputedPlan?.budgetExceeded) return;
    await persistCurrentPlanRecord(true);
    const btnTxt = document.getElementById('save-btn-text');
    if (btnTxt) btnTxt.textContent = 'Saved for Offline Use';
  });

  document.getElementById('print-plan-btn')?.addEventListener('click', () => {
    window.print();
  });

  // Section F: Live Weather & Environmental Vulnerability
  async function renderSectionF() {
    const badgeEl = document.getElementById('weather-badge');
    const summaryEl = document.getElementById('weather-summary-banner');
    const envGridEl = document.getElementById('env-grid');
    if (!envGridEl) return;

    const districtRec = farm?.district ? await getDistrictByNameOrId(farm.district) : null;
    const weather = farm?.district ? await fetchDistrictWeather(farm.district) : { available: false, reason: 'No district selected' };

    if (badgeEl) {
      if (weather.available) {
        badgeEl.innerHTML = `<span class="material-symbols-outlined text-base" aria-hidden="true">${weather.isCached ? 'cloud_done' : 'partly_cloudy_day'}</span><span>${weather.isCached ? 'Cached 7-day forecast' : 'Live 7-day forecast'}</span>`;
      } else {
        badgeEl.innerHTML = `<span class="material-symbols-outlined text-base" aria-hidden="true">cloud_off</span><span>Weather unavailable</span>`;
      }
    }

    if (summaryEl) {
      if (weather.available) {
        const ts = new Date(weather.updatedAt).toLocaleString('en-IN');
        summaryEl.textContent = `${weather.districtName} (representative HQ: ${weather.resolvedLocation}): Next 7 days total rain ~${weather.totalRainMm} mm (peak ${weather.maxRainDayMm} mm/day), temperature ${weather.minTempC}–${weather.maxTempC}°C. Updated: ${ts} (${weather.source}).`;
      } else {
        summaryEl.textContent = `Live weather unavailable (${weather.reason}). Environmental notes below use your farm setup and Bihar district reference data.`;
      }
    }

    const drainageNote = farm?.drainage === 'slow'
      ? 'Water stays for several days on your field. Keep drainage channels open and avoid over-irrigation.'
      : farm?.drainage === 'moderate'
        ? 'Water drains moderately. Maintain shallow side bunds during heavy showers.'
        : farm?.drainage === 'quick'
          ? 'Water drains quickly on your field. Maintain light side channels.'
          : 'Drainage condition is unknown — inspect field runoff during rain.';

    const cropSens = resolvedItems.length > 0
      ? resolvedItems.map((i) => `${i.crop.names?.en || i.crop.id}: ${i.crop.floodSensitivity} flood sensitivity`).join(' • ')
      : 'Select a crop to check flood and waterlogging sensitivity.';

    const fmiscStatus = districtRec?.floodVulnerability?.level === 'high'
      ? `District-level FMISC reference notes recurring flood vulnerability in ${districtRec.nameEn} (this is a district indicator, not a guaranteed field-level flood prediction).`
      : `District-level flood classification for ${districtRec?.nameEn || farm?.district || 'your district'} is ${districtRec?.floodVulnerability?.level || 'unknown'} — check local panchayat/KVK advisories.`;

    envGridEl.innerHTML = `
      <div class="bg-surface border border-outline-variant rounded-lg p-5 flex flex-col gap-2">
        <p class="font-title text-title-md text-on-surface">Field drainage &amp; history</p>
        <p class="font-body text-body-md text-on-surface-variant">${drainageNote}</p>
      </div>
      <div class="bg-surface border border-outline-variant rounded-lg p-5 flex flex-col gap-2">
        <p class="font-title text-title-md text-on-surface">Crop tolerance</p>
        <p class="font-body text-body-md text-on-surface-variant">${cropSens}</p>
      </div>
      <div class="bg-harvest-container border border-harvest-yellow rounded-lg p-5 flex flex-col gap-2">
        <p class="font-title text-title-md text-on-harvest-container">District readiness</p>
        <p class="font-body text-body-md text-on-harvest-container">${fmiscStatus}</p>
      </div>
    `;
  }
  renderSectionF();

  // Section G: Dynamic Crop Calendar for primary crop
  if (resolvedItems.length > 0) {
    const primary = resolvedItems[0].crop;
    const season = farm?.season && farm.season !== 'unknown' ? farm.season : primary.supportedSeasons[0];
    const calEntries = await getCropCalendar(primary.id, season);
    const calGrid = document.getElementById('calendar-grid');
    const calLim = document.getElementById('calendar-limitations');
    if (calGrid && calEntries.length > 0) {
      const cal = calEntries[0];
      calGrid.innerHTML = `
        <div class="bg-surface border border-outline-variant rounded-lg p-5 flex flex-col gap-2">
          <span class="inline-flex self-start px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-md">${cal.sowingWindow.windowLabel}</span>
          <p class="font-title text-title-md text-on-surface">Seed &amp; Land Prep</p>
          <p class="font-body text-body-md text-on-surface-variant">${cal.seedPurchasing.guidance} ${cal.landPreparation.guidance}</p>
        </div>
        <div class="bg-surface border border-outline-variant rounded-lg p-5 flex flex-col gap-2">
          <span class="inline-flex self-start px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-md">Irrigation</span>
          <p class="font-title text-title-md text-on-surface">Key Water Stages</p>
          <p class="font-body text-body-md text-on-surface-variant">${cal.irrigationMilestones.map((m) => `${m.stage} (${m.relativeDays})`).join('; ')}</p>
        </div>
        <div class="bg-surface border border-outline-variant rounded-lg p-5 flex flex-col gap-2">
          <span class="inline-flex self-start px-3 py-1 rounded-full bg-harvest-container text-on-harvest-container font-label text-label-md">${cal.cropMaintenance.relativeDays}</span>
          <p class="font-title text-title-md text-on-surface">Crop Maintenance</p>
          <p class="font-body text-body-md text-on-surface-variant">${cal.cropMaintenance.guidance}</p>
        </div>
        <div class="bg-primary-container border border-primary rounded-lg p-5 flex flex-col gap-2">
          <span class="inline-flex self-start px-3 py-1 rounded-full bg-primary text-on-primary font-label text-label-md">${cal.estimatedHarvestingWindow.windowLabel}</span>
          <p class="font-title text-title-md text-on-primary-container">Harvest Preparation</p>
          <p class="font-body text-body-md text-on-primary-container">${cal.harvestPreparation.guidance}</p>
        </div>
      `;
      if (calLim) {
        calLim.textContent = 'Note: Calendar windows are general Bihar seasonal references (relative days from sowing/transplanting). Confirm exact dates and fertiliser doses with local KVK advisories.';
      }
    }
  }

  // Language switcher
  const toggleBtn = document.getElementById('lang-toggle-btn');
  const langPanel = document.getElementById('lang-panel');
  const currentLangLabel = document.getElementById('current-lang-label');
  const langNames = { en: 'English', hi: 'हिन्दी', bho: 'भोजपुरी', mai: 'मैथिली', mag: 'मगही' };

  function applyLanguage(lang) {
    activeLang = TRANSLATIONS[lang] ? lang : 'en';
    const dict = TRANSLATIONS[activeLang];
    if (currentLangLabel) currentLangLabel.textContent = langNames[activeLang] || 'English';
    renderSimulatorInputs();
    renderPlan(activeLang);
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    saveLanguage(activeLang);
  }

  toggleBtn?.addEventListener('click', () => {
    const isHidden = langPanel.hasAttribute('hidden');
    if (isHidden) { langPanel.removeAttribute('hidden'); toggleBtn.setAttribute('aria-expanded', 'true'); }
    else { langPanel.setAttribute('hidden', ''); toggleBtn.setAttribute('aria-expanded', 'false'); }
  });

  document.querySelectorAll('.lang-option').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyLanguage(btn.getAttribute('data-lang'));
      langPanel.setAttribute('hidden', '');
      toggleBtn.setAttribute('aria-expanded', 'false');
    });
  });

  applyLanguage(activeLang);
}

initFarmingPlan();
