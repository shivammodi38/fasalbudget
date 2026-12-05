import {
  getSavedPlans,
  deleteSavedPlan,
  duplicateSavedPlan,
  saveCurrentPlan,
  saveFarmData,
  getSavedLanguage,
  saveLanguage
} from './storage.js';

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
    offline_badge: 'Available without internet • Saved on this device',
    saved_heading: 'My Saved Farming Plans',
    btn_new_plan: 'Make a New Plan',
    btn_open: 'Open Plan',
    btn_duplicate: 'Duplicate',
    btn_delete: 'Delete',
    btn_confirm_delete: 'Confirm Delete',
    btn_cancel: 'Cancel',
    btn_start_plan: 'Start My Farm Plan',
    empty_title: 'You have not saved any farming plans yet.',
    empty_desc: 'Complete your farm setup and click "Save Plan Offline" to keep a plan on this device.',
    lbl_saved_tag: 'Saved Offline',
    lbl_budget: 'Total Budget',
    lbl_reserve: 'Emergency Reserve',
    lbl_acres: 'Cultivated Land',
    lbl_expenses: 'Est. Expenses',
    lbl_profit: 'Est. Profit (Normal)',
    lbl_saved_date: 'Saved on',
    lbl_compare_pick: 'Compare',
    compare_title: 'Side-by-Side Saved Plan Comparison'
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
    offline_badge: 'बिना इंटरनेट उपलब्ध • इस फोन में सहेजा गया',
    saved_heading: 'मेरी सहेजी गई खेती की योजनाएं',
    btn_new_plan: 'नई योजना बनाएं',
    btn_open: 'योजना खोलें',
    btn_duplicate: 'नकल बनाएं',
    btn_delete: 'हटाएं',
    btn_confirm_delete: 'पक्का हटाएं',
    btn_cancel: 'रद्द करें',
    btn_start_plan: 'मेरी खेती योजना शुरू करें',
    empty_title: 'आपने अभी तक कोई खेती की योजना नहीं सहेजी है।',
    empty_desc: 'अपने खेत की जानकारी भरें और फोन में सहेजने के लिए "योजना ऑफलाइन सहेजें" दबाएं।',
    lbl_saved_tag: 'ऑफलाइन सहेजा गया',
    lbl_budget: 'कुल बजट',
    lbl_reserve: 'आपातकालीन बचत',
    lbl_acres: 'खेती की जमीन',
    lbl_expenses: 'अनुमानित खर्च',
    lbl_profit: 'अनुमानित लाभ (सामान्य)',
    lbl_saved_date: 'सहेजने की तारीख',
    lbl_compare_pick: 'तुलना करें',
    compare_title: 'दो सहेजी गई योजनाओं की तुलना'
  },
  bho: { tagline: 'सही योजना, बढ़िया खेती।', nav_home: 'घर', nav_plan: 'खेती के योजना बनाईं', nav_my_plans: 'हमर योजना', m_nav_home: 'घर', m_nav_plan: 'योजना', m_nav_saved: 'बचावल योजना', choose_lang: 'आपन भाषा चुनीं', offline_badge: 'बिना नेट के चलेला • फोन में सेव बा', saved_heading: 'हमर बचावल खेती के योजना', btn_new_plan: 'नया योजना बनाईं', btn_open: 'योजना खोलीं', btn_duplicate: 'दोसर कॉपी', btn_delete: 'हटाईं' },
  mai: { tagline: 'सही योजना, नीक खेती।', nav_home: 'मुख्य पन्ना', nav_plan: 'खेतीक योजना बनाउ', nav_my_plans: 'हमर योजना', m_nav_home: 'मुख्य', m_nav_plan: 'योजना', m_nav_saved: 'सहेजल योजना', choose_lang: 'अपना भाषा चुनू', offline_badge: 'बिना इंटरनेट उपलब्ध • फोन में सहेजल अछि', saved_heading: 'हमर सहेजल खेतीक योजना', btn_new_plan: 'नव योजना बनाउ', btn_open: 'योजना खोलू', btn_duplicate: 'नकल बनाउ', btn_delete: 'हटाउ' },
  mag: { tagline: 'सही योजना, बढ़िया खेती।', nav_home: 'घर', nav_plan: 'खेती के योजना बनावा', nav_my_plans: 'हमर योजना', m_nav_home: 'घर', m_nav_plan: 'योजना', m_nav_saved: 'राखल योजना', choose_lang: 'अपन भाषा चुना', offline_badge: 'बिना नेट के उपलब्ध • फोन में राखल हई', saved_heading: 'हमर राखल खेती के योजना', btn_new_plan: 'नया योजना बनावा', btn_open: 'योजना खोला', btn_duplicate: 'नकल बनावा', btn_delete: 'हटावा' }
};

function fmtInr(val) {
  if (typeof val === 'string' && val.startsWith('₹')) return val;
  const num = Number(val);
  if (!Number.isFinite(num)) return '—';
  return `${num < 0 ? '-' : ''}₹${Math.abs(Math.round(num)).toLocaleString('en-IN')}`;
}

function fmtSignedInr(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '—';
  return `${num >= 0 ? '+' : '-'}₹${Math.abs(Math.round(num)).toLocaleString('en-IN')}`;
}

function getPlanMetrics(plan) {
  const acres = Array.isArray(plan.allocations)
    ? Number(plan.allocations.reduce((s, a) => s + Number(a.acres || 0), 0).toFixed(2))
    : null;
  const prod = plan.scenarios?.normal?.totalProduction ?? null;
  return {
    acres: acres !== null ? `${acres} ac` : '—',
    expenses: plan.expenseBreakdown?.total !== undefined ? fmtInr(plan.expenseBreakdown.total) : '—',
    reserve: plan.emergencyReserve !== undefined ? fmtInr(plan.emergencyReserve) : (plan.reserve || '—'),
    production: prod !== null ? `${prod} qtl` : '—',
    normalProfit: plan.scenarios?.normal?.netProfit !== undefined ? fmtSignedInr(plan.scenarios.normal.netProfit) : '—',
    badProfit: plan.scenarios?.bad?.netProfit !== undefined ? fmtSignedInr(plan.scenarios.bad.netProfit) : '—',
    crops: plan.crops || '—'
  };
}

function initMyPlansPage() {
  let activeLang = getSavedLanguage();
  let selectedForCompare = new Set();
  let pendingDeleteId = null;

  const plansGrid = document.getElementById('plans-grid');
  const compareSection = document.getElementById('compare-plans-section');

  function renderComparison(plans, lang) {
    if (!compareSection) return;
    const dict = { ...TRANSLATIONS.en, ...(TRANSLATIONS[lang] || {}) };
    const picked = plans.filter((p) => selectedForCompare.has(String(p.planId || p.id)));
    if (picked.length !== 2) {
      compareSection.setAttribute('hidden', '');
      compareSection.innerHTML = '';
      return;
    }

    const [p1, p2] = picked;
    const m1 = getPlanMetrics(p1);
    const m2 = getPlanMetrics(p2);

    const rows = [
      ['Crop combination', m1.crops, m2.crops],
      ['Cultivated acreage', m1.acres, m2.acres],
      ['Total expenses', m1.expenses, m2.expenses],
      ['Emergency reserve', m1.reserve, m2.reserve],
      ['Estimated production', m1.production, m2.production],
      ['Expected profit (Normal)', m1.normalProfit, m2.normalProfit],
      ['Bad-season profit/loss', m1.badProfit, m2.badProfit]
    ];

    compareSection.innerHTML = `
      <div class="flex items-center justify-between gap-3">
        <h2 class="font-headline text-headline-md text-on-surface">${dict.compare_title}</h2>
        <button id="clear-compare-btn" type="button" class="font-label text-label-md text-primary underline">Clear selection</button>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b-2 border-outline-variant">
              <th class="py-2 pr-4 font-label text-label-lg text-on-surface-variant">Metric</th>
              <th class="py-2 px-4 font-label text-label-lg text-on-surface">${p1.title || 'Plan 1'}</th>
              <th class="py-2 pl-4 font-label text-label-lg text-on-surface">${p2.title || 'Plan 2'}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-outline-variant font-body text-body-md">
            ${rows.map(([label, v1, v2]) => `
              <tr>
                <td class="py-2.5 pr-4 font-title text-title-md text-on-surface-variant">${label}</td>
                <td class="py-2.5 px-4 tabular-nums">${v1}</td>
                <td class="py-2.5 pl-4 tabular-nums">${v2}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    compareSection.removeAttribute('hidden');
    document.getElementById('clear-compare-btn')?.addEventListener('click', () => {
      selectedForCompare.clear();
      renderPlans(activeLang);
    });
  }

  function renderPlans(lang) {
    if (!plansGrid) return;
    const dict = { ...TRANSLATIONS.en, ...(TRANSLATIONS[lang] || {}) };
    const plans = getSavedPlans();

    if (plans.length === 0) {
      selectedForCompare.clear();
      renderComparison([], lang);
      plansGrid.innerHTML = `
        <div class="col-span-full bg-surface-card border border-outline-variant rounded-xl p-8 text-center flex flex-col items-center gap-4">
          <span class="material-symbols-outlined text-4xl text-on-surface-variant" aria-hidden="true">folder_open</span>
          <div>
            <p class="font-headline text-headline-md text-on-surface">${dict.empty_title}</p>
            <p class="font-body text-body-md text-on-surface-variant mt-1">${dict.empty_desc}</p>
          </div>
          <a href="./farm-setup.html" class="inline-flex items-center justify-center min-h-12 px-6 py-3 rounded bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg">${dict.btn_start_plan}</a>
        </div>
      `;
      return;
    }

    plansGrid.innerHTML = plans.map((plan, idx) => {
      const id = String(plan.planId || plan.id);
      const district = plan.farm?.district || 'Bihar';
      const season = plan.farm?.season && plan.farm.season !== 'unknown'
        ? `${plan.farm.season.charAt(0).toUpperCase()}${plan.farm.season.slice(1)}`
        : 'Season N/A';
      const metrics = getPlanMetrics(plan);
      const budgetStr = plan.farm?.budget ? fmtInr(plan.farm.budget) : (plan.budget || '—');
      const dateStr = plan.savedAt || (plan.updatedAt ? new Date(plan.updatedAt).toLocaleDateString('en-IN') : '—');
      const borderClass = idx === 0 ? 'border-2 border-primary' : 'border border-outline-variant';
      const isChecked = selectedForCompare.has(id);
      const isConfirmingDelete = pendingDeleteId === id;

      return `
        <article data-plan-id="${id}" class="bg-surface-card ${borderClass} rounded-xl p-6 flex flex-col gap-4 h-full">
          <div class="flex items-start justify-between gap-3">
            <div>
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-md mb-2">
                <span class="w-2.5 h-2.5 rounded-full bg-primary"></span>
                ${dict.lbl_saved_tag}
              </span>
              <h2 class="font-headline text-headline-md text-on-surface">${plan.title || `${season} Plan — ${district}`}</h2>
              <p class="font-body text-body-md text-on-surface-variant">${metrics.crops} • ${district} • ${season}</p>
            </div>
            <label class="inline-flex items-center gap-2 font-label text-label-md text-on-surface cursor-pointer shrink-0">
              <input type="checkbox" data-compare-id="${id}" ${isChecked ? 'checked' : ''} class="compare-plan-checkbox w-5 h-5 rounded border-outline text-primary focus:ring-primary">
              <span>${dict.lbl_compare_pick}</span>
            </label>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-surface rounded-lg p-4 border border-outline-variant">
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${dict.lbl_budget}</p>
              <p class="font-title text-title-md text-on-surface tabular-nums">${budgetStr}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${dict.lbl_reserve}</p>
              <p class="font-title text-title-md text-primary tabular-nums">${metrics.reserve}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${dict.lbl_acres}</p>
              <p class="font-title text-title-md text-on-surface tabular-nums">${metrics.acres}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${dict.lbl_expenses}</p>
              <p class="font-title text-title-md text-on-surface tabular-nums">${metrics.expenses}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${dict.lbl_profit}</p>
              <p class="font-title text-title-md text-primary tabular-nums">${metrics.normalProfit}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${dict.lbl_saved_date}</p>
              <p class="font-body text-body-md text-on-surface-variant">${dateStr}</p>
            </div>
          </div>

          <footer class="mt-auto pt-2 flex flex-wrap gap-2.5">
            <button type="button" data-open-plan="${id}" class="open-plan-btn flex-1 min-w-[120px] inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg">
              ${dict.btn_open}
            </button>
            <button type="button" data-dup-plan="${id}" class="dup-plan-btn inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded border-2 border-outline-variant bg-surface text-on-surface hover:border-primary font-label text-label-md">
              ${dict.btn_duplicate}
            </button>
            ${isConfirmingDelete ? `
              <button type="button" data-confirm-delete="${id}" class="confirm-delete-btn inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded bg-error text-on-error font-label text-label-md">
                ${dict.btn_confirm_delete}
              </button>
              <button type="button" class="cancel-delete-btn inline-flex items-center justify-center min-h-12 px-3 py-2.5 rounded border border-outline-variant bg-surface text-on-surface font-label text-label-md">
                ${dict.btn_cancel}
              </button>
            ` : `
              <button type="button" data-delete-plan="${id}" class="delete-plan-btn inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded border-2 border-outline-variant bg-surface text-on-error-container hover:border-warning-red font-label text-label-md">
                ${dict.btn_delete}
              </button>
            `}
          </footer>
        </article>
      `;
    }).join('');

    plansGrid.querySelectorAll('.open-plan-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-open-plan');
        const found = getSavedPlans().find((p) => String(p.planId || p.id) === String(targetId));
        if (found) {
          if (found.farm) saveFarmData(found.farm);
          saveCurrentPlan(found);
        }
        window.location.href = './farming-plan.html';
      });
    });

    plansGrid.querySelectorAll('.dup-plan-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        duplicateSavedPlan(btn.getAttribute('data-dup-plan'));
        renderPlans(activeLang);
      });
    });

    plansGrid.querySelectorAll('.delete-plan-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        pendingDeleteId = btn.getAttribute('data-delete-plan');
        renderPlans(activeLang);
      });
    });

    plansGrid.querySelectorAll('.cancel-delete-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        pendingDeleteId = null;
        renderPlans(activeLang);
      });
    });

    plansGrid.querySelectorAll('.confirm-delete-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-confirm-delete');
        selectedForCompare.delete(id);
        deleteSavedPlan(id);
        pendingDeleteId = null;
        renderPlans(activeLang);
      });
    });

    plansGrid.querySelectorAll('.compare-plan-checkbox').forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = cb.getAttribute('data-compare-id');
        if (cb.checked) {
          if (selectedForCompare.size >= 2) {
            const first = selectedForCompare.values().next().value;
            selectedForCompare.delete(first);
          }
          selectedForCompare.add(id);
        } else {
          selectedForCompare.delete(id);
        }
        renderPlans(activeLang);
      });
    });

    renderComparison(plans, lang);
  }

  // Language switcher
  const toggleBtn = document.getElementById('lang-toggle-btn');
  const langPanel = document.getElementById('lang-panel');
  const currentLangLabel = document.getElementById('current-lang-label');
  const langNames = { en: 'English', hi: 'हिन्दी', bho: 'भोजपुरी', mai: 'मैथिली', mag: 'मगही' };

  function applyLanguage(lang) {
    activeLang = TRANSLATIONS[lang] ? lang : 'en';
    document.documentElement.lang = activeLang;
    const dict = { ...TRANSLATIONS.en, ...(TRANSLATIONS[activeLang] || {}) };
    if (currentLangLabel) currentLangLabel.textContent = langNames[activeLang] || 'English';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    saveLanguage(activeLang);
    renderPlans(activeLang);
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

initMyPlansPage();
