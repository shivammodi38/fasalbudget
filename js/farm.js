import { getFarmData, saveFarmData, getSavedLanguage } from './storage.js';
import { setupLanguageSwitcher, t } from './i18n.js';

const DISTRICTS = [
  'Araria', 'Arwal', 'Aurangabad', 'Banka', 'Begusarai', 'Bhagalpur', 'Bhojpur', 'Buxar',
  'Darbhanga', 'East Champaran', 'Gaya', 'Gopalganj', 'Jamui', 'Jehanabad', 'Kaimur', 'Katihar',
  'Khagaria', 'Kishanganj', 'Lakhisarai', 'Madhepura', 'Madhubani', 'Munger', 'Muzaffarpur', 'Nalanda',
  'Nawada', 'Patna', 'Purnia', 'Rohtas', 'Saharsa', 'Samastipur', 'Saran', 'Sheikhpura',
  'Sheohar', 'Sitamarhi', 'Siwan', 'Supaul', 'Vaishali', 'West Champaran'
];

function initFarmQuestionnaire() {
  const districtGrid = document.getElementById('district-grid');
  const districtSearch = document.getElementById('district-search');
  const landInput = document.getElementById('land-input');
  const budgetInput = document.getElementById('budget-input');
  const stepCounter = document.getElementById('step-counter');
  const progressBar = document.getElementById('progress-bar');
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');
  const nextLabel = document.getElementById('next-label');
  const summaryEl = document.getElementById('selected-summary');

  if (!districtGrid || !landInput || !budgetInput) return;

  const existing = getFarmData();
  const state = {
    district: existing?.district || 'Nalanda',
    landArea: existing?.landArea ?? Number(landInput.value || 3),
    budget: existing?.budget ?? Number(budgetInput.value || 50000),
    season: existing?.season && existing.season !== 'unknown' ? existing.season : 'rabi',
    soil: existing?.soil || 'loamy',
    water: existing?.water || 'enough',
    flood: existing?.flood || 'no',
    drainage: existing?.drainage || 'quick',
    goal: existing?.goal && existing.goal !== 'unknown' ? existing.goal : 'balanced'
  };

  landInput.value = state.landArea;
  budgetInput.value = state.budget;

  let currentStep = 1;
  const totalSteps = 9;
  let activeLang = getSavedLanguage();

  function persist() {
    saveFarmData(state);
  }

  function updateSummary() {
    const b = Number(state.budget || 0).toLocaleString('en-IN');
    const unit = t('q2_unit', activeLang);
    summaryEl.textContent = `${state.district} • ${state.landArea} ${unit} • ₹${b}`;
  }

  function syncChoiceCards() {
    ['season', 'soil', 'water', 'flood', 'drainage', 'goal'].forEach((group) => {
      const val = state[group];
      document.querySelectorAll(`.choice-card[data-group="${group}"]`).forEach((card) => {
        const isSelected = card.getAttribute('data-val') === val;
        card.classList.toggle('border-primary', isSelected);
        card.classList.toggle('bg-primary-container', isSelected);
        card.classList.toggle('border-outline-variant', !isSelected);
        card.classList.toggle('bg-surface', !isSelected);
      });
    });
  }

  function renderDistricts(filter = '') {
    const q = filter.trim().toLowerCase();
    const filtered = DISTRICTS.filter((d) => d.toLowerCase().includes(q));
    districtGrid.innerHTML = filtered.map((d) => {
      const active = d === state.district;
      return `<button type="button" data-district="${d}" class="district-btn min-h-[48px] px-3 py-2 rounded-lg border-2 text-left font-label text-label-md transition-colors ${active ? 'border-primary bg-primary-container text-on-primary-container' : 'border-outline-variant bg-surface text-on-surface hover:border-primary'}">${d}</button>`;
    }).join('');

    districtGrid.querySelectorAll('.district-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.district = btn.getAttribute('data-district');
        renderDistricts(districtSearch.value);
        updateSummary();
        persist();
      });
    });
  }

  function updateStepText() {
    stepCounter.textContent = t('step_counter', activeLang, { step: currentStep, total: totalSteps });
    nextLabel.textContent = currentStep === totalSteps
      ? t('btn_find_crops', activeLang)
      : t('btn_next', activeLang);
  }

  function showStep(step) {
    currentStep = step;
    document.querySelectorAll('.step-pane').forEach((p) => {
      if (Number(p.getAttribute('data-step')) === step) p.removeAttribute('hidden');
      else p.setAttribute('hidden', '');
    });
    progressBar.style.width = `${((step / totalSteps) * 100).toFixed(2)}%`;
    prevBtn.disabled = step === 1;
    updateStepText();
  }

  districtSearch.addEventListener('input', () => renderDistricts(districtSearch.value));
  renderDistricts();
  syncChoiceCards();
  updateSummary();

  document.getElementById('land-minus')?.addEventListener('click', () => {
    const val = Math.max(0.5, Number(landInput.value || 1) - 0.5);
    landInput.value = val;
    state.landArea = val;
    updateSummary();
    persist();
  });

  document.getElementById('land-plus')?.addEventListener('click', () => {
    const val = Math.min(50, Number(landInput.value || 1) + 0.5);
    landInput.value = val;
    state.landArea = val;
    updateSummary();
    persist();
  });

  landInput.addEventListener('input', () => {
    state.landArea = Number(landInput.value || 0);
    updateSummary();
    persist();
  });

  budgetInput.addEventListener('input', () => {
    state.budget = Number(budgetInput.value || 0);
    updateSummary();
    persist();
  });

  document.querySelectorAll('.budget-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.budget-chip').forEach((c) => {
        c.classList.remove('border-primary', 'bg-primary-container', 'text-on-primary-container');
        c.classList.add('border-outline-variant', 'bg-surface', 'text-on-surface');
      });
      chip.classList.add('border-primary', 'bg-primary-container', 'text-on-primary-container');
      chip.classList.remove('border-outline-variant', 'bg-surface', 'text-on-surface');
      const val = chip.getAttribute('data-budget');
      if (val !== 'other') {
        budgetInput.value = val;
        state.budget = Number(val);
        updateSummary();
        persist();
      } else {
        budgetInput.focus();
      }
    });
  });

  document.querySelectorAll('.choice-card').forEach((card) => {
    card.addEventListener('click', () => {
      const group = card.getAttribute('data-group');
      const val = card.getAttribute('data-val');
      if (group && val) {
        state[group] = val;
        syncChoiceCards();
        persist();
      }
    });
  });

  prevBtn.addEventListener('click', () => {
    if (currentStep > 1) showStep(currentStep - 1);
  });

  nextBtn.addEventListener('click', () => {
    persist();
    if (currentStep < totalSteps) {
      showStep(currentStep + 1);
    } else {
      window.location.href = './find-crop.html';
    }
  });

  setupLanguageSwitcher((lang) => {
    activeLang = lang;
    updateStepText();
    updateSummary();
  });
}

initFarmQuestionnaire();
