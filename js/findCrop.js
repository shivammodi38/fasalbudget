import { getFarmData, getSavedLanguage, saveLanguage } from './storage.js';
import { loadAllCrops, getAllMarketPrices, getDistrictByNameOrId, formatValueOrUnavailable } from './dataService.js';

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
    page_heading: 'Bihar Crop Reference Profiles',
    page_subheading: 'Reference agricultural and financial data for all 8 supported crops. Personalised suitability scoring is not enabled yet.',
    btn_combo: 'Show Me a Combination of Crops',
    btn_choose: 'View Reference Plan',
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
    page_heading: 'बिहार फसल संदर्भ जानकारी',
    page_subheading: 'सभी 8 फसलों के लिए संदर्भ कृषि और वित्तीय डेटा। व्यक्तिगत अनुशंसा इंजन अभी सक्रिय नहीं है।',
    btn_combo: 'फसलों का मिला-जुला विकल्प दिखाएं',
    btn_choose: 'संदर्भ योजना देखें',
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
    page_heading: 'बिहार फसल संदर्भ जानकारी',
    page_subheading: 'सब 8 गो फसल खातिर कृषि आ लागत के संदर्भ जानकारी। अभी ई व्यक्तिगत AI सिफारिश ना ह।',
    btn_combo: 'मिला के खेती के उपाय देखीं',
    btn_choose: 'संदर्भ योजना देखीं',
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
    page_heading: 'बिहार फसल संदर्भ विवरण',
    page_subheading: 'सभ 8 फसलक लेल कृषि आ खर्चक संदर्भ डेटा। व्यक्तिगत AI अनुशंसा एखन लागू नहि अछि।',
    btn_combo: 'मिलल-जुलल खेतीक विकल्प देखू',
    btn_choose: 'संदर्भ योजना देखू',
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
    page_heading: 'बिहार फसल संदर्भ जानकारी',
    page_subheading: 'सब 8 फसल ला कृषि आ खर्चा के संदर्भ जानकारी। अभी ई व्यक्तिगत AI सिफारिश न हई।',
    btn_combo: 'मिला के खेती के विकल्प देखा',
    btn_choose: 'संदर्भ योजना देखा',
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

function getStatusBadgeText(crop) {
  if (crop.officialMspReference?.applicable) {
    return 'Verified MSP • Est. Cost';
  }
  return 'Illustrative Data';
}

function renderCropCard(crop, marketPrice, lang) {
  const name = crop.names?.[lang] || crop.names?.en || crop.id;
  const durationText = crop.durationDays
    ? `${crop.durationDays.min}–${crop.durationDays.max} days`
    : 'Duration unavailable';
  const waterText = formatValueOrUnavailable(crop.waterRequirementLabel, (v) => v, 'Water info unavailable');
  const costText = formatValueOrUnavailable(crop.estimatedCostPerAcre, (v) => `${formatInr(v)} / acre`, 'Unavailable');
  const yieldObj = crop.yieldQuintalsPerAcre;
  const yieldText = yieldObj && Number.isFinite(yieldObj.expected)
    ? `${yieldObj.expected} qtl/acre (${yieldObj.min}–${yieldObj.max})`
    : 'Unavailable';

  const mspObj = marketPrice?.officialMsp || crop.officialMspReference;
  const mspText = mspObj?.applicable && Number.isFinite(mspObj.amountPerQuintal)
    ? `${formatInr(mspObj.amountPerQuintal)} / qtl (${mspObj.marketingSeason})`
    : 'Not applicable';

  const localPriceVal = marketPrice?.estimatedSellingPricePerQuintal ?? crop.estimatedSellingPricePerQuintal;
  const localPriceText = formatValueOrUnavailable(localPriceVal, (v) => `${formatInr(v)} / qtl (est.)`, 'Unavailable');

  const seasonsText = Array.isArray(crop.supportedSeasons) && crop.supportedSeasons.length
    ? crop.supportedSeasons.map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(', ')
    : 'Unavailable';
  const soilsText = Array.isArray(crop.compatibleSoils) && crop.compatibleSoils.length
    ? crop.compatibleSoils.map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(', ')
    : 'Unavailable';

  return `
    <article data-component-id="card-action" data-component-type="card" data-component-variant="action" class="bg-surface-card border border-outline-variant rounded-xl overflow-hidden flex flex-col h-full">
      <img src="${crop.image}" alt="${crop.imageAlt || name}" class="w-full h-48 object-cover bg-light-green">
      <div class="p-6 flex flex-col gap-4 flex-1">
        <div class="flex items-start justify-between gap-2">
          <div>
            <h2 data-crop-id="${crop.id}" data-design-text-token="headline-md" class="font-headline text-headline-md text-on-surface-card">${name}</h2>
            <p data-design-text-token="body-md" class="font-body text-body-md text-on-surface-variant">${durationText} • ${waterText}</p>
          </div>
          <span data-component-id="badge-reference" role="status" class="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-green text-on-primary-container font-label text-label-md shrink-0">
            <span class="material-symbols-outlined text-base" aria-hidden="true">info</span>
            <span>${getStatusBadgeText(crop)}</span>
          </span>
        </div>

        <div class="bg-surface rounded-lg p-4 border border-outline-variant flex flex-col gap-2">
          <div class="flex justify-between gap-2">
            <span class="font-body text-body-md text-on-surface-variant">Est. expense (illustrative)</span>
            <span class="font-title text-title-md text-on-surface tabular-nums">${costText}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="font-body text-body-md text-on-surface-variant">Est. yield</span>
            <span class="font-title text-title-md text-primary tabular-nums">${yieldText}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="font-body text-body-md text-on-surface-variant">Official MSP</span>
            <span class="font-body text-body-md font-semibold text-on-surface tabular-nums text-right">${mspText}</span>
          </div>
          <div class="flex justify-between gap-2">
            <span class="font-body text-body-md text-on-surface-variant">Est. local price</span>
            <span class="font-body text-body-md text-on-surface-variant tabular-nums">${localPriceText}</span>
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <p class="font-label text-label-lg text-on-surface">Reference notes</p>
          <ul class="flex flex-col gap-1 font-body text-body-md text-on-surface-variant">
            <li class="flex items-center gap-2"><span class="material-symbols-outlined text-primary text-lg" aria-hidden="true">calendar_month</span>Seasons: ${seasonsText}</li>
            <li class="flex items-center gap-2"><span class="material-symbols-outlined text-primary text-lg" aria-hidden="true">landscape</span>Soils: ${soilsText}</li>
            <li class="flex items-center gap-2"><span class="material-symbols-outlined text-primary text-lg" aria-hidden="true">water_drop</span>Drainage: ${formatValueOrUnavailable(crop.drainageRequirement)}</li>
          </ul>
        </div>

        <footer class="pt-2 mt-auto flex flex-col gap-2.5">
          <a href="/farming-plan.html?crop=${encodeURIComponent(crop.id)}" class="inline-flex items-center justify-center min-h-[52px] px-4 py-3 rounded bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg">
            <span data-i18n="btn_choose" data-design-text-token="label-lg">View Reference Plan</span>
          </a>
          <button type="button" class="compare-btn inline-flex items-center justify-center min-h-[48px] px-4 py-2 rounded border-2 border-primary bg-surface-card text-primary hover:bg-primary-container font-label text-label-lg">
            <span data-i18n="btn_compare" data-design-text-token="label-lg">Compare Crops</span>
          </button>
        </footer>
      </div>
    </article>
  `;
}

function renderComparisonRow(crop, marketPrice, lang) {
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

async function initFindCropPage() {
  let activeLang = getSavedLanguage();
  const farmData = getFarmData();

  const summaryPillEl = document.getElementById('farm-summary-pill');
  const cardsGridEl = document.getElementById('crops-reference-grid');
  const compareTbodyEl = document.getElementById('compare-tbody');
  const missingBannerEl = document.getElementById('missing-farm-banner');

  // Render farmer summary from fasalbudget_farm (handling missing inputs gracefully)
  if (summaryPillEl) {
    if (!farmData) {
      summaryPillEl.textContent = 'No farm profile saved yet • Showing Bihar crop reference data';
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
  } catch (err) {
    if (cardsGridEl) {
      cardsGridEl.innerHTML = `
        <div class="col-span-full bg-error-container text-on-error-container rounded-xl p-6 border border-outline-variant">
          <p class="font-title text-title-md">Unable to load crop reference dataset.</p>
          <p class="font-body text-body-md mt-1">Please reload the page or check local data files.</p>
        </div>
      `;
    }
    return;
  }

  const priceMap = new Map((marketData.prices || []).map((p) => [p.cropId, p]));

  function renderAll(lang) {
    if (cardsGridEl) {
      cardsGridEl.innerHTML = crops.map((c) => renderCropCard(c, priceMap.get(c.id), lang)).join('');
      cardsGridEl.querySelectorAll('.compare-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.getElementById('compare-section')?.scrollIntoView({ behavior: 'smooth' });
        });
      });
    }
    if (compareTbodyEl) {
      compareTbodyEl.innerHTML = crops.map((c) => renderComparisonRow(c, priceMap.get(c.id), lang)).join('');
    }
  }

  // Combo toggle (kept for Stitch UI parity, clearly marked as Phase 3 placeholder)
  const comboBtn = document.getElementById('combo-toggle-btn');
  const comboPanel = document.getElementById('combo-panel');
  comboBtn?.addEventListener('click', () => {
    if (comboPanel.hasAttribute('hidden')) comboPanel.removeAttribute('hidden');
    else comboPanel.setAttribute('hidden', '');
  });

  // Language switcher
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
