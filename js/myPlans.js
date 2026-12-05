import {
  getSavedPlans,
  deleteSavedPlan,
  duplicateSavedPlan,
  saveCurrentPlan,
  saveFarmData,
  getSavedLanguage
} from './storage.js';
import { setupLanguageSwitcher, t } from './i18n.js';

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
      [t('lbl_acres', lang), m1.acres, m2.acres],
      [t('lbl_expenses', lang), m1.expenses, m2.expenses],
      [t('lbl_reserve', lang), m1.reserve, m2.reserve],
      ['Estimated production', m1.production, m2.production],
      [t('lbl_profit', lang), m1.normalProfit, m2.normalProfit],
      ['Bad-season profit/loss', m1.badProfit, m2.badProfit]
    ];

    compareSection.innerHTML = `
      <div class="flex items-center justify-between gap-3">
        <h2 class="font-headline text-headline-md text-on-surface">${t('compare_title', lang)}</h2>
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
    const plans = getSavedPlans();

    if (plans.length === 0) {
      selectedForCompare.clear();
      renderComparison([], lang);
      plansGrid.innerHTML = `
        <div class="col-span-full bg-surface-card border border-outline-variant rounded-xl p-8 text-center flex flex-col items-center gap-4">
          <span class="material-symbols-outlined text-4xl text-on-surface-variant" aria-hidden="true">folder_open</span>
          <div>
            <p class="font-headline text-headline-md text-on-surface">${t('empty_title', lang)}</p>
            <p class="font-body text-body-md text-on-surface-variant mt-1">${t('empty_desc', lang)}</p>
          </div>
          <a href="./farm-setup.html" class="inline-flex items-center justify-center min-h-12 px-6 py-3 rounded bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg">${t('btn_start_plan', lang)}</a>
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
                ${t('lbl_saved_tag', lang)}
              </span>
              <h2 class="font-headline text-headline-md text-on-surface">${plan.title || `${season} Plan — ${district}`}</h2>
              <p class="font-body text-body-md text-on-surface-variant">${metrics.crops} • ${district} • ${season}</p>
            </div>
            <label class="inline-flex items-center gap-2 font-label text-label-md text-on-surface cursor-pointer shrink-0">
              <input type="checkbox" data-compare-id="${id}" ${isChecked ? 'checked' : ''} class="compare-plan-checkbox w-5 h-5 rounded border-outline text-primary focus:ring-primary">
              <span>${t('lbl_compare_pick', lang)}</span>
            </label>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-surface rounded-lg p-4 border border-outline-variant">
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${t('lbl_budget', lang)}</p>
              <p class="font-title text-title-md text-on-surface tabular-nums">${budgetStr}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${t('lbl_reserve', lang)}</p>
              <p class="font-title text-title-md text-primary tabular-nums">${metrics.reserve}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${t('lbl_acres', lang)}</p>
              <p class="font-title text-title-md text-on-surface tabular-nums">${metrics.acres}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${t('lbl_expenses', lang)}</p>
              <p class="font-title text-title-md text-on-surface tabular-nums">${metrics.expenses}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${t('lbl_profit', lang)}</p>
              <p class="font-title text-title-md text-primary tabular-nums">${metrics.normalProfit}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${t('lbl_saved_date', lang)}</p>
              <p class="font-body text-body-md text-on-surface-variant">${dateStr}</p>
            </div>
          </div>

          <footer class="mt-auto pt-2 flex flex-wrap gap-2.5">
            <button type="button" data-open-plan="${id}" class="open-plan-btn flex-1 min-w-[120px] inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg">
              ${t('btn_open', lang)}
            </button>
            <button type="button" data-dup-plan="${id}" class="dup-plan-btn inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded border-2 border-outline-variant bg-surface text-on-surface hover:border-primary font-label text-label-md">
              ${t('btn_duplicate', lang)}
            </button>
            ${isConfirmingDelete ? `
              <button type="button" data-confirm-delete="${id}" class="confirm-delete-btn inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded bg-error text-on-error font-label text-label-md">
                ${t('btn_confirm_delete', lang)}
              </button>
              <button type="button" class="cancel-delete-btn inline-flex items-center justify-center min-h-12 px-3 py-2.5 rounded border border-outline-variant bg-surface text-on-surface font-label text-label-md">
                ${t('btn_cancel', lang)}
              </button>
            ` : `
              <button type="button" data-delete-plan="${id}" class="delete-plan-btn inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded border-2 border-outline-variant bg-surface text-on-error-container hover:border-warning-red font-label text-label-md">
                ${t('btn_delete', lang)}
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

  setupLanguageSwitcher((lang) => {
    activeLang = lang;
    renderPlans(lang);
  });
}

initMyPlansPage();
