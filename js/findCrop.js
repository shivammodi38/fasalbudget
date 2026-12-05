import { getFarmData, getSavedLanguage, saveLanguage, saveSelectedCrop, saveCurrentPlan } from './storage.js';
import { loadAllCrops, getAllMarketPrices, getDistrictByNameOrId, formatValueOrUnavailable } from './dataService.js';
import { recommendCrops } from './recommendationEngine.js';
import { optimizeLandAllocation } from './landOptimizer.js';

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
    page_heading: 'Crops recommended for your farm.',
    page_subheading: 'Filtered by your season, soil, water, flood/drainage conditions, and 15% emergency budget reserve.',
    btn_combo: 'Show Me a Combination of Crops',
    btn_choose: 'Choose This Crop',
    btn_compare: 'Compare Crops'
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
    page_heading: 'आपके खेत के लिए उपयुक्त फसलें।',
    page_subheading: 'आपके मौसम, मिट्टी, पानी, बाढ़/निकासी और 15% आपातकालीन बचत को ध्यान में रखकर चुनी गई।',
    btn_combo: 'फसलों का मिला-जुला विकल्प दिखाएं',
    btn_choose: 'यह फसल चुनें',
    btn_compare: 'फसलों की तुलना करें'
  },
  bho: {
    tagline: 'सही योजना, बढ़िया खेती।',
    nav_home: 'घर',
    nav_plan: 'खेती के योजना बनाईं',
    nav_my_plans: 'हमर योजना',
    m_nav_home: 'घर',
    m_nav_plan: 'योजना',
    m_nav_saved: 'बचावल योजना',
    choose_lang: 'आपन भाषा चुनीं',
    page_heading: 'रउआ खेत खातिर सही फसल।',
    page_subheading: 'मौसम, माटी, पानी आ 15% आपातकालीन बचत के हिसाब से चुनल गइल।',
    btn_combo: 'मिला के खेती के उपाय देखीं',
    btn_choose: 'ई फसल चुनीं',
    btn_compare: 'फसल के मिलान करीं'
  },
  mai: {
    tagline: 'सही योजना, नीक खेती।',
    nav_home: 'मुख्य पन्ना',
    nav_plan: 'खेतीक योजना बनाउ',
    nav_my_plans: 'हमर योजना',
    m_nav_home: 'मुख्य',
    m_nav_plan: 'योजना',
    m_nav_saved: 'सहेजल योजना',
    choose_lang: 'अपना भाषा चुनू',
    page_heading: 'अहाँक खेत लेल उपयुक्त फसल।',
    page_subheading: 'अहाँक मौसम, माटि, पानि आ 15% आपातकालीन बचतक अनुसार चुनल गेल।',
    btn_combo: 'मिलल-जुलल खेतीक विकल्प देखू',
    btn_choose: 'ई फसल चुनू',
    btn_compare: 'फसलक तुलना करू'
  },
  mag: {
    tagline: 'सही योजना, बढ़िया खेती।',
    nav_home: 'घर',
    nav_plan: 'खेती के योजना बनावा',
    nav_my_plans: 'हमर योजना',
    m_nav_home: 'घर',
    m_nav_plan: 'योजना',
    m_nav_saved: 'राखल योजना',
    choose_lang: 'अपन भाषा चुना',
    page_heading: 'तोहर खेत ला सही फसल।',
    page_subheading: 'तोहर मौसम, माटी, पानी आ 15% आपातकालीन बचत के हिसाब से चुनल हई।',
    btn_combo: 'मिला के खेती के विकल्प देखा',
    btn_choose: 'ई फसल चुना',
    btn_compare: 'फसल के तुलना करा'
  }
};

function formatInr(amount) {
  if (amount === null || amount === undefined || !Number.isFinite(Number(amount))) {
    return 'Unavailable';
  }
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

function formatSeasonLabel(season) {
  if (!season || season === 'unknown') return 'Season not set';
  return `${season.charAt(0).toUpperCase()}${season.slice(1)} Season`;
}

function renderRecommendationCard(rec, lang, index) {
  const { crop, marketPrice } = rec;
  const name = crop.names?.[lang] || crop.names?.en || crop.id;
  const durationText = crop.durationDays
    ? `${crop.durationDays.min}–${crop.durationDays.max} days`
    : 'Duration unavailable';
  const waterText = formatValueOrUnavailable(crop.waterRequirementLabel, (v) => v, 'Water info unavailable');
  const costText = formatValueOrUnavailable(crop.estimatedCostPerAcre, (v) => `${formatInr(v)} / acre`, 'Unavailable');
  const revText = formatValueOrUnavailable(rec.estimatedRevenuePerAcre, (v) => `${formatInr(v)} / acre (est.)`, 'Unavailable');

  const mspObj = marketPrice?.officialMsp || crop.officialMspReference;
  const mspText = mspObj?.applicable && Number.isFinite(mspObj.amountPerQuintal)
    ? `${formatInr(mspObj.amountPerQuintal)} / qtl (${mspObj.marketingSeason})`
    : 'Not applicable';

  const acresText = rec.recommendedAcres !== null
    ? `${rec.recommendedAcres} ${rec.recommendedAcres === 1 ? 'acre' : 'acres'} (${formatInr(rec.estimatedTotalCost)} total)`
    : 'Set land & budget to calculate';

  const badgeHtml = rec.needsCare
    ? `<span data-component-id="badge-warning" role="status" class="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-harvest-container text-on-harvest-container font-label text-label-md shrink-0">
        <span class="material-symbols-outlined text-base" aria-hidden="true">warning</span>
        <span>Suitable with care</span>
      </span>`
    : `<span data-component-id="badge-success" role="status" class="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-md shrink-0">
        <span class="material-symbols-outlined text-base" aria-hidden="true">check_circle</span>
        <span>Good match</span>
      </span>`;

  const reasonsHtml = (rec.reasons || [])
    .map((r) => `<li class="flex items-start gap-2"><span class="material-symbols-outlined text-primary text-lg shrink-0" aria-hidden="true">check</span><span>${r}</span></li>`)
    .join('');

  const cautionsHtml = (rec.cautions || []).slice(0, 2)
    .map((c) => `<li class="flex items-start gap-2"><span class="material-symbols-outlined text-on-harvest-container text-lg shrink-0" aria-hidden="true">info</span><span>${c}</span></li>`)
    .join('');

  const borderClass = index === 0 ? 'border-2 border-primary' : 'border border-outline-variant';

  return `
    <article data-crop-card="${crop.id}" data-component-id="card-action" data-component-type="card" data-component-variant="action" class="bg-surface-card ${borderClass} rounded-xl overflow-hidden flex flex-col h-full">
      <img src="${crop.image}" alt="${crop.imageAlt || name}" onerror="this.onerror=null;this.src='./images/crops/moong.svg';" class="w-full h-48 object-cover bg-light-green">
      <div class="p-6 flex flex-col gap-4 flex-1">
        <div class="flex items-start justify-between gap-2">
          <div>
            <h2 data-crop-id="${crop.id}" data-design-text-token="headline-md" class="font-headline text-headline-md text-on-surface-card">${name}</h2>
            <p data-design-text-token="body-md" class="font-body text-body-md text-on-surface-variant">${durationText} • ${waterText}</p>
          </div>
          ${badgeHtml}
        </div>

        <div class="bg-surface rounded-lg p-4 border border-outline-variant flex flex-col gap-2">
          <div class="flex justify-between gap-2">
            <span class="font-body text-body-md text-on-surface-variant">Est. expense</span>
            <span class="font-title text-title-md text-on-surface tabular-nums">${costText}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="font-body text-body-md text-on-surface-variant">Est. revenue</span>
            <span class="font-title text-title-md text-primary tabular-nums">${revText}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="font-body text-body-md text-on-surface-variant">Affordable plan</span>
            <span class="font-body text-body-md font-semibold text-on-surface tabular-nums text-right">${acresText}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="font-body text-body-md text-on-surface-variant">Official MSP</span>
            <span class="font-body text-body-md text-on-surface-variant tabular-nums text-right">${mspText}</span>
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <p class="font-label text-label-lg text-on-surface">Why this crop?</p>
          <ul class="flex flex-col gap-1 font-body text-body-md text-on-surface-variant">
            ${reasonsHtml}
            ${cautionsHtml}
          </ul>
        </div>

        <footer class="pt-2 mt-auto flex flex-col gap-2.5">
          <button type="button" data-select-crop="${crop.id}" class="select-crop-btn inline-flex items-center justify-center min-h-[52px] px-4 py-3 rounded bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg">
            <span data-i18n="btn_choose" data-design-text-token="label-lg">Choose This Crop</span>
          </button>
          <button type="button" class="compare-btn inline-flex items-center justify-center min-h-[48px] px-4 py-2 rounded border-2 border-primary bg-surface-card text-primary hover:bg-primary-container font-label text-label-lg">
            <span data-i18n="btn_compare" data-design-text-token="label-lg">Compare Crops</span>
          </button>
        </footer>
      </div>
    </article>
  `;
}

function renderComparisonRow(rec, lang) {
  const { crop, marketPrice } = rec;
  const nameEn = crop.names?.en || crop.id;
  const nameLocal = crop.names?.[lang] || crop.names?.hi || nameEn;
  const displayName = nameLocal !== nameEn ? `${nameEn} (${nameLocal})` : nameEn;
  const cost = formatValueOrUnavailable(crop.estimatedCostPerAcre, formatInr);
  const yieldRange = crop.yieldQuintalsPerAcre
    ? `${crop.yieldQuintalsPerAcre.min}–${crop.yieldQuintalsPerAcre.max} qtl (exp. ${crop.yieldQuintalsPerAcre.expected})`
    : 'Unavailable';
  const mspObj = marketPrice?.officialMsp || crop.officialMspReference;
  const mspCell = mspObj?.applicable && Number.isFinite(mspObj.amountPerQuintal)
    ? `${formatInr(mspObj.amountPerQuintal)} (${mspObj.marketingSeason})`
    : 'N/A';
  const duration = crop.durationDays ? `${crop.durationDays.min}–${crop.durationDays.max} days` : 'Unavailable';

  return `
    <tr>
      <td class="py-3 pr-4 font-title text-title-md">${displayName}</td>
      <td class="py-3 px-4 tabular-nums">${cost}</td>
      <td class="py-3 px-4 tabular-nums">${yieldRange}</td>
      <td class="py-3 px-4 tabular-nums">${mspCell}</td>
      <td class="py-3 px-4">${formatValueOrUnavailable(crop.waterRequirementLabel)}</td>
      <td class="py-3 pl-4">${duration}</td>
    </tr>
  `;
}

function renderExcludedSummary(excludedCrops, lang) {
  if (!excludedCrops || excludedCrops.length === 0) return '';
  const items = excludedCrops.map(({ crop, exclusions }) => {
    const name = crop.names?.[lang] || crop.names?.en || crop.id;
    return `
      <div class="bg-surface-card border border-outline-variant rounded-lg p-4 flex items-center gap-4">
        <img src="${crop.image}" alt="${crop.imageAlt || name}" onerror="this.onerror=null;this.src='./images/crops/moong.svg';" class="w-16 h-16 rounded object-cover shrink-0 bg-light-green">
        <div>
          <p class="font-title text-title-md text-on-surface">${name}</p>
          <p class="font-body text-body-md text-on-error-container">${exclusions[0]}</p>
        </div>
      </div>
    `;
  }).join('');

  return `
    <section class="flex flex-col gap-3" aria-label="Excluded crops">
      <h2 class="font-title text-title-lg text-on-surface">Excluded Crops (Constraint Check)</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        ${items}
      </div>
    </section>
  `;
}

async function initFindCropPage() {
  let activeLang = getSavedLanguage();
  const farmData = getFarmData();

  const summaryPillEl = document.getElementById('farm-summary-pill');
  const cardsGridEl = document.getElementById('crops-reference-grid');
  const compareTbodyEl = document.getElementById('compare-tbody');
  const missingBannerEl = document.getElementById('missing-farm-banner');
  const engineNotesEl = document.getElementById('engine-notes-banner');
  const excludedContainerEl = document.getElementById('excluded-crops-section');

  if (summaryPillEl) {
    if (!farmData) {
      summaryPillEl.textContent = 'No farm profile saved yet • Showing general crop options';
      missingBannerEl?.removeAttribute('hidden');
    } else {
      const districtRecord = farmData.district ? await getDistrictByNameOrId(farmData.district) : null;
      const districtLabel = districtRecord ? districtRecord.nameEn : (farmData.district || 'District not set');
      const landLabel = farmData.landArea !== null ? `${farmData.landArea} Acres` : 'Land not set';
      const budgetLabel = farmData.budget !== null ? `${formatInr(farmData.budget)} Budget` : 'Budget not set';
      const seasonLabel = formatSeasonLabel(farmData.season);
      summaryPillEl.textContent = `${districtLabel} • ${landLabel} • ${budgetLabel} • ${seasonLabel}`;
    }
  }

  let crops = [];
  let marketData = { prices: [] };
  try {
    [crops, marketData] = await Promise.all([loadAllCrops(), getAllMarketPrices()]);
  } catch {
    if (cardsGridEl) {
      cardsGridEl.innerHTML = `
        <div class="col-span-full bg-error-container text-on-error-container rounded-xl p-6 border border-outline-variant">
          <p class="font-title text-title-md">Unable to load crop dataset.</p>
          <p class="font-body text-body-md mt-1">Please reload the page or check local data files.</p>
        </div>
      `;
    }
    return;
  }

  const recommendationResult = recommendCrops(farmData, crops, marketData.prices);
  const optimizationResult = optimizeLandAllocation({
    farm: recommendationResult.farm,
    compatibleRecommendations: recommendationResult.allCompatible,
    marketPrices: marketData.prices
  });

  if (engineNotesEl) {
    const { budgetSummary, unknownInputs, inference } = recommendationResult;
    const reserveNote = budgetSummary.totalBudget !== null
      ? `15% Emergency Reserve Protected: ${formatInr(budgetSummary.emergencyReserve)} kept safe • ${formatInr(budgetSummary.usableBudget)} usable for cultivation.`
      : 'Set your budget in Farm Setup to calculate affordable acreage with a 15% emergency reserve.';
    const unknownNote = unknownInputs.length > 0
      ? ` Unknown conditions (${unknownInputs.join(', ')}) were not guessed — review cautions on each card.`
      : '';
    const modelNote = inference.available
      ? ' Powered by local CART Decision Tree (synthetic compatibility prototype) + agricultural constraint rules.'
      : ' Agricultural constraint rules active (ML model unavailable).';
    engineNotesEl.textContent = `${reserveNote}${unknownNote}${modelNote}`;
    engineNotesEl.removeAttribute('hidden');
  }

  function renderAll(lang) {
    const { topRecommendations, allCompatible, excludedCrops } = recommendationResult;
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;

    if (cardsGridEl) {
      if (topRecommendations.length === 0) {
        cardsGridEl.innerHTML = `
          <div class="col-span-full bg-harvest-container text-on-harvest-container rounded-xl p-6 border border-outline-variant">
            <p class="font-title text-title-lg">No supported crop fits all current constraints.</p>
            <p class="font-body text-body-md mt-1">Check your season, flood/drainage setting, or budget in <a href="./farm-setup.html" class="underline font-semibold">Farm Setup</a>.</p>
          </div>
        `;
      } else {
        cardsGridEl.innerHTML = topRecommendations
          .map((rec, idx) => renderRecommendationCard(rec, lang, idx))
          .join('');
      }

      // Restore localized button labels inside freshly rendered cards
      cardsGridEl.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        if (dict[key]) el.textContent = dict[key];
      });

      cardsGridEl.querySelectorAll('.compare-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.getElementById('compare-section')?.scrollIntoView({ behavior: 'smooth' });
        });
      });

      cardsGridEl.querySelectorAll('.select-crop-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cropId = btn.getAttribute('data-select-crop');
          const rec = allCompatible.find((r) => r.crop.id === cropId);
          if (rec) {
            saveSelectedCrop({
              cropId: rec.crop.id,
              recommendedAcres: rec.recommendedAcres,
              estimatedCostPerAcre: rec.crop.estimatedCostPerAcre,
              estimatedTotalCost: rec.estimatedTotalCost,
              suitabilityTier: rec.suitabilityTier,
              reasons: rec.reasons,
              cautions: rec.cautions
            });
            saveCurrentPlan({
              mode: 'single',
              farm: recommendationResult.farm,
              allocations: [{ cropId: rec.crop.id, acres: rec.recommendedAcres }]
            });
          }
          window.location.href = `./farming-plan.html?crop=${encodeURIComponent(cropId)}`;
        });
      });
    }

    if (compareTbodyEl) {
      compareTbodyEl.innerHTML = allCompatible.map((rec) => renderComparisonRow(rec, lang)).join('');
    }

    if (excludedContainerEl) {
      excludedContainerEl.innerHTML = renderExcludedSummary(excludedCrops, lang);
    }
  }

  const comboBtn = document.getElementById('combo-toggle-btn');
  const comboPanel = document.getElementById('combo-panel');
  const comboTitleEl = document.getElementById('combo-panel-title');
  const comboSubEl = document.getElementById('combo-panel-subtitle');
  const comboGridEl = document.getElementById('combo-allocations-grid');
  const viewComboBtn = document.getElementById('view-combo-plan-btn');

  function renderComboPanel(lang) {
    if (!comboGridEl || !comboTitleEl || !comboSubEl) return;
    const chosenPlan = optimizationResult.bestMultiPlan || optimizationResult.bestPlan;
    if (!optimizationResult.feasible || !chosenPlan) {
      comboTitleEl.textContent = 'Multi-Crop Combination Unavailable';
      comboSubEl.textContent = optimizationResult.reason || 'Set your land area and budget in Farm Setup to compute a crop mix.';
      comboGridEl.innerHTML = '';
      if (viewComboBtn) viewComboBtn.setAttribute('hidden', '');
      return;
    }

    const totalCult = chosenPlan.totalCultivatedAcres;
    const totalLand = chosenPlan.totalLand;
    const isMulti = chosenPlan.mode === 'multi';
    comboTitleEl.textContent = isMulti
      ? `Smart Two-Crop Mix (${totalCult} of ${totalLand} Acres)`
      : `Single-Crop Best Fit (${totalCult} of ${totalLand} Acres)`;
    comboSubEl.textContent = isMulti
      ? `Keeps ${formatInr(chosenPlan.emergencyReserve)} safe for emergencies. Expected net profit: ${formatInr(chosenPlan.expectedProfit)} (illustrative).`
      : `${optimizationResult.reason} Keeps ${formatInr(chosenPlan.emergencyReserve)} safe for emergencies.`;

    const cards = chosenPlan.allocations.map((a, idx) => {
      const name = a.crop.names?.[lang] || a.crop.names?.en || a.crop.id;
      const barColor = idx === 0 ? 'bg-harvest-yellow' : 'bg-primary';
      return `
        <div class="bg-surface-card border border-outline-variant rounded-lg p-4 flex items-center gap-3">
          <span class="w-4 h-12 rounded ${barColor} shrink-0"></span>
          <div>
            <p class="font-title text-title-md text-on-surface">${name} — ${a.acres} acres</p>
            <p class="font-body text-body-md text-on-surface-variant tabular-nums">Expense: ${formatInr(a.totalCost)}</p>
          </div>
        </div>
      `;
    });

    if (chosenPlan.remainingLand > 0) {
      cards.push(`
        <div class="bg-surface-card border border-outline-variant rounded-lg p-4 flex items-center gap-3">
          <span class="w-4 h-12 rounded bg-outline-variant shrink-0"></span>
          <div>
            <p class="font-title text-title-md text-on-surface">Kept Unplanted — ${chosenPlan.remainingLand} acres</p>
            <p class="font-body text-body-md text-on-surface-variant">Protects your ${formatInr(chosenPlan.emergencyReserve)} emergency fund</p>
          </div>
        </div>
      `);
    }

    comboGridEl.innerHTML = cards.join('');
    if (viewComboBtn) {
      viewComboBtn.removeAttribute('hidden');
      viewComboBtn.onclick = () => {
        saveCurrentPlan({
          mode: chosenPlan.mode,
          farm: recommendationResult.farm,
          allocations: chosenPlan.allocations.map((a) => ({ cropId: a.crop.id, acres: a.acres }))
        });
        window.location.href = './farming-plan.html?mode=combo';
      };
    }
  }

  comboBtn?.addEventListener('click', () => {
    if (comboPanel.hasAttribute('hidden')) {
      renderComboPanel(activeLang);
      comboPanel.removeAttribute('hidden');
    } else {
      comboPanel.setAttribute('hidden', '');
    }
  });

  const toggleBtn = document.getElementById('lang-toggle-btn');
  const langPanel = document.getElementById('lang-panel');
  const currentLangLabel = document.getElementById('current-lang-label');
  const langNames = { en: 'English', hi: 'हिन्दी', bho: 'भोजपुरी', mai: 'मैथिली', mag: 'मगही' };

  function applyLanguage(lang) {
    activeLang = TRANSLATIONS[lang] ? lang : 'en';
    const dict = TRANSLATIONS[activeLang];
    if (currentLangLabel) currentLangLabel.textContent = langNames[activeLang] || 'English';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    saveLanguage(activeLang);
    renderAll(activeLang);
  }

  toggleBtn?.addEventListener('click', () => {
    const isHidden = langPanel.hasAttribute('hidden');
    if (isHidden) {
      langPanel.removeAttribute('hidden');
      toggleBtn.setAttribute('aria-expanded', 'true');
    } else {
      langPanel.setAttribute('hidden', '');
      toggleBtn.setAttribute('aria-expanded', 'false');
    }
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

initFindCropPage();
