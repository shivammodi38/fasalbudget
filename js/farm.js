import { getFarmData, saveFarmData, getSavedLanguage, saveLanguage } from './storage.js';

const DISTRICTS = [
  'Araria', 'Arwal', 'Aurangabad', 'Banka', 'Begusarai', 'Bhagalpur', 'Bhojpur', 'Buxar',
  'Darbhanga', 'East Champaran', 'Gaya', 'Gopalganj', 'Jamui', 'Jehanabad', 'Kaimur', 'Katihar',
  'Khagaria', 'Kishanganj', 'Lakhisarai', 'Madhepura', 'Madhubani', 'Munger', 'Muzaffarpur', 'Nalanda',
  'Nawada', 'Patna', 'Purnia', 'Rohtas', 'Saharsa', 'Samastipur', 'Saran', 'Sheikhpura',
  'Sheohar', 'Sitamarhi', 'Siwan', 'Supaul', 'Vaishali', 'West Champaran'
];

const TRANSLATIONS = {
  en: { tagline: 'Plan Smart. Grow Better.', nav_home: 'Home', nav_plan: 'Make a Farm Plan', nav_my_plans: 'My Plans', m_nav_home: 'Home', m_nav_plan: 'Plan', m_nav_saved: 'Saved Plans', choose_lang: 'Choose your language', q1_title: 'Where is your farm?', q2_title: 'How much land do you have?', q3_title: 'How much money can you spend on farming?', q4_title: 'When are you planning to grow your crop?', q5_title: 'What kind of soil do you have?', q6_title: 'How much water is available?', q7_title: 'Does your field experience flooding or waterlogging?', q8_title: 'How well does rainwater drain from your field?', q9_title: 'What is your main farming goal?', btn_back: 'Back', btn_next: 'Next' },
  hi: { tagline: 'सही योजना, बेहतर खेती।', nav_home: 'होम', nav_plan: 'खेती की योजना बनाएं', nav_my_plans: 'मेरी योजनाएं', m_nav_home: 'होम', m_nav_plan: 'योजना', m_nav_saved: 'सहेजी योजनाएं', choose_lang: 'अपनी भाषा चुनें', q1_title: 'आपका खेत कहाँ है?', q2_title: 'आपके पास कितनी जमीन है?', q3_title: 'आप खेती पर कितना पैसा खर्च कर सकते हैं?', q4_title: 'आप फसल कब उगाने की योजना बना रहे हैं?', q5_title: 'आपके खेत की मिट्टी कैसी है?', q6_title: 'सिंचाई के लिए कितना पानी उपलब्ध है?', q7_title: 'क्या आपके खेत में बाढ़ या पानी भरने की समस्या होती है?', q8_title: 'बारिश का पानी आपके खेत से कितनी जल्दी निकलता है?', q9_title: 'खेती से आपका मुख्य लक्ष्य क्या है?', btn_back: 'पीछे', btn_next: 'आगे' },
  bho: { tagline: 'सही योजना, बढ़िया खेती।', nav_home: 'घर', nav_plan: 'खेती के योजना बनाईं', nav_my_plans: 'हमर योजना', m_nav_home: 'घर', m_nav_plan: 'योजना', m_nav_saved: 'बचावल योजना', choose_lang: 'आपन भाषा चुनीं', q1_title: 'रउआ खेत कहाँ बा?', q2_title: 'रउआ पास केतना जमीन बा?', q3_title: 'खेती प केतना पइसा खरच कर सकेनी?', q4_title: 'कवन मौसम में फसल लगावे के बा?', q5_title: 'खेत के माटी कइसन बा?', q6_title: 'पानी के केतना सुविधा बा?', q7_title: 'का खेत में बाढ़ भा पानी लागेला?', q8_title: 'बरखा के पानी खेत से कइसे निकलेला?', q9_title: 'खेती से मुख्य मकसद का बा?', btn_back: 'पाछे', btn_next: 'आगे' },
  mai: { tagline: 'सही योजना, नीक खेती।', nav_home: 'मुख्य पन्ना', nav_plan: 'खेतीक योजना बनाउ', nav_my_plans: 'हमर योजना', m_nav_home: 'मुख्य', m_nav_plan: 'योजना', m_nav_saved: 'सहेजल योजना', choose_lang: 'अपना भाषा चुनू', q1_title: 'अहाँक खेत कतऽ अछि?', q2_title: 'अहाँ लग कतेक जमीन अछि?', q3_title: 'खेती पर कतेक टाका खर्च कऽ सकैत छी?', q4_title: 'कोन मौसम में फसल लगेबाक अछि?', q5_title: 'खेतक माटि केहन अछि?', q6_title: 'पटौनी लेल कतेक पानि उपलब्ध अछि?', q7_title: 'की खेत में बाढ़ि वा पानि जमैत अछि?', q8_title: 'वर्षाक पानि खेत सँ कोना बहराइत अछि?', q9_title: 'खेती सँ मुख्य उद्देश्य की अछि?', btn_back: 'पाछू', btn_next: 'आगाँ' },
  mag: { tagline: 'सही योजना, बढ़िया खेती।', nav_home: 'घर', nav_plan: 'खेती के योजना बनावा', nav_my_plans: 'हमर योजना', m_nav_home: 'घर', m_nav_plan: 'योजना', m_nav_saved: 'राखल योजना', choose_lang: 'अपन भाषा चुना', q1_title: 'तोहर खेत कहाँ हई?', q2_title: 'तोहरा पास केतना जमीन हई?', q3_title: 'खेती पर केतना पइसा खरचा कर सका हा?', q4_title: 'कवन मौसम में फसल लगावे के हई?', q5_title: 'खेत के माटी कइसन हई?', q6_title: 'पानी केतना मिल जा हई?', q7_title: 'का खेत में बाढ़ या पानी भर जा हई?', q8_title: 'बरसा के पानी खेत से कइसे निकला हई?', q9_title: 'खेती से मुख्य का चाहत हा?', btn_back: 'पाछे', btn_next: 'आगे' }
};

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

  function persist() {
    saveFarmData(state);
  }

  function updateSummary() {
    const b = Number(state.budget || 0).toLocaleString('en-IN');
    summaryEl.textContent = `${state.district} • ${state.landArea} acres • ₹${b}`;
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

  function showStep(step) {
    currentStep = step;
    document.querySelectorAll('.step-pane').forEach((p) => {
      if (Number(p.getAttribute('data-step')) === step) p.removeAttribute('hidden');
      else p.setAttribute('hidden', '');
    });
    stepCounter.textContent = `Question ${step} of ${totalSteps}`;
    progressBar.style.width = `${((step / totalSteps) * 100).toFixed(2)}%`;
    prevBtn.disabled = step === 1;
    nextLabel.textContent = step === totalSteps ? 'Find Crops for My Farm' : 'Next';
  }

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

  // Language switcher
  const toggleBtn = document.getElementById('lang-toggle-btn');
  const langPanel = document.getElementById('lang-panel');
  const currentLangLabel = document.getElementById('current-lang-label');
  const langNames = { en: 'English', hi: 'हिन्दी', bho: 'भोजपुरी', mai: 'मैथिली', mag: 'मगही' };

  function applyLanguage(lang) {
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    if (currentLangLabel) currentLangLabel.textContent = langNames[lang] || 'English';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    saveLanguage(lang);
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

  const savedLang = getSavedLanguage();
  if (savedLang && TRANSLATIONS[savedLang]) applyLanguage(savedLang);
}

initFarmQuestionnaire();
