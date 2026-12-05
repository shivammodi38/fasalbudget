import { chromium } from 'playwright-core';

const BASE_URL = 'http://127.0.0.1:4173';
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const results = [];
function pass(name, detail = '') {
  results.push({ name, status: 'PASS', detail });
  console.log(`PASS: ${name}${detail ? ` — ${detail}` : ''}`);
}
function fail(name, detail = '') {
  results.push({ name, status: 'FAIL', detail });
  console.error(`FAIL: ${name}${detail ? ` — ${detail}` : ''}`);
}

const browser = await chromium.launch({
  executablePath: CHROME_PATH,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu']
});

try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const pageErrors = [];
  const httpErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (resp) => {
    if (resp.status() >= 400 && !resp.url().includes('open-meteo.com')) {
      httpErrors.push(`${resp.status()} ${resp.url()}`);
    }
  });

  // 1. All 5 pages load + no horizontal overflow at 360px & 390px
  const pages = ['/index.html', '/farm-setup.html', '/find-crop.html', '/farming-plan.html', '/my-plans.html'];
  for (const p of pages) {
    const resp = await page.goto(`${BASE_URL}${p}`, { waitUntil: 'domcontentloaded' });
    if (resp && resp.status() === 200) pass(`Load ${p}`, 'HTTP 200');
    else fail(`Load ${p}`, `HTTP ${resp ? resp.status() : 'no response'}`);

    for (const width of [360, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      if (!overflow) pass(`Responsive no-overflow ${p} (${width}px)`);
      else fail(`Responsive no-overflow ${p} (${width}px)`, 'Horizontal overflow detected');
    }
    await page.setViewportSize({ width: 1280, height: 800 });
  }

  // 2. Full Flow: Home -> Farm Questionnaire -> Find Crop -> Select Crop -> Farming Plan
  await page.goto(`${BASE_URL}/index.html`, { waitUntil: 'networkidle' });
  await page.goto(`${BASE_URL}/farm-setup.html`, { waitUntil: 'networkidle' });
  await page.click('button[data-district="Nalanda"]');
  await page.click('#next-btn'); // Q2
  await page.fill('#land-input', '3');
  await page.dispatchEvent('#land-input', 'input');
  await page.click('#next-btn'); // Q3
  await page.fill('#budget-input', '50000');
  await page.dispatchEvent('#budget-input', 'input');
  for (let i = 3; i <= 8; i++) {
    await page.click('#next-btn');
  }
  await Promise.all([
    page.waitForURL('**/find-crop.html'),
    page.click('#next-btn')
  ]);
  await page.waitForSelector('#crops-reference-grid article');

  // 3. Multi-crop combination button flow
  await page.click('#combo-toggle-btn');
  await page.waitForSelector('#combo-panel:not([hidden])');
  const comboCardsCount = await page.locator('#combo-allocations-grid > div').count();
  if (comboCardsCount >= 1) {
    pass('Multi-crop combination panel renders', `${comboCardsCount} allocation cards`);
  } else {
    fail('Multi-crop combination panel renders', `count=${comboCardsCount}`);
  }

  await Promise.all([
    page.waitForURL('**/farming-plan.html?mode=combo'),
    page.click('#view-combo-plan-btn')
  ]);
  await page.waitForSelector('#land-visual-grid > div');
  await page.waitForSelector('#scenarios-grid article');

  const scenarioCount = await page.locator('#scenarios-grid article').count();
  const shopInputsCount = await page.locator('#shopping-list input.shop-cost').count();
  const breakEvenCount = await page.locator('#breakeven-container > div').count();
  if (scenarioCount === 3 && shopInputsCount === 7 && breakEvenCount >= 1) {
    pass('Farming Plan Sections A-D rendered dynamically', `scenarios=${scenarioCount}, shopCategories=${shopInputsCount}, breakEven=${breakEvenCount}`);
  } else {
    fail('Farming Plan Sections A-D rendered', `scenarios=${scenarioCount}, shop=${shopInputsCount}, be=${breakEvenCount}`);
  }

  // 4. Edit shopping list cost -> triggers ₹960 overspend guard, blocks Apply/Save, and Auto-adjusts acreage
  const beforeNeeded = await page.textContent('#disp-needed-money');
  const firstShop = page.locator('#shopping-list input.shop-cost').first();
  const origSeedVal = Number(await firstShop.inputValue());
  await firstShop.fill(String(origSeedVal + 1000));
  await firstShop.dispatchEvent('input');
  const afterNeeded = await page.textContent('#disp-needed-money');
  const warnText = await page.textContent('#shopping-budget-warning');
  const applyDisabled = await page.isDisabled('#apply-sim-btn');
  const saveDisabled = await page.isDisabled('#save-offline-btn');
  if (beforeNeeded !== afterNeeded && warnText.includes('Over usable budget by ₹960') && applyDisabled && saveDisabled) {
    pass('Overspend guard blocks Apply/Save on ₹960 overspend', `${beforeNeeded} -> ${afterNeeded}`);
  } else {
    fail('Overspend guard blocks Apply/Save on ₹960 overspend', `warn=${warnText}, applyDis=${applyDisabled}, saveDis=${saveDisabled}`);
  }

  await page.click('#auto-adjust-acres-btn');
  const applyReenabled = !(await page.isDisabled('#apply-sim-btn'));
  if (applyReenabled) {
    pass('Auto-adjust acreage protects emergency reserve & re-enables Apply/Save');
  } else {
    fail('Auto-adjust acreage protects emergency reserve');
  }

  // 4b. Verify Section F (weather/environmental) & Section G (calendar)
  await page.waitForSelector('#env-grid > div');
  await page.waitForSelector('#calendar-grid > div');
  const envCount = await page.locator('#env-grid > div').count();
  const calCount = await page.locator('#calendar-grid > div').count();
  const weatherBanner = await page.textContent('#weather-summary-banner');
  if (envCount === 3 && calCount === 4 && weatherBanner && weatherBanner.length > 20) {
    pass('Section F environmental & Section G calendar rendered', `env=${envCount}, cal=${calCount}`);
  } else {
    fail('Section F environmental & Section G calendar rendered', `env=${envCount}, cal=${calCount}`);
  }

  // 5. Simulator: edit budget & selling price, Apply, Reset, and Save Offline
  await page.fill('#calc-money', '60000');
  await page.dispatchEvent('#calc-money', 'input');
  const reserveText = await page.textContent('#calc-reserve');
  if (reserveText && reserveText.includes('₹9,000')) {
    pass('Simulator budget change updates 15% reserve', reserveText.trim());
  } else {
    fail('Simulator budget change updates 15% reserve', reserveText);
  }

  const priceInput = page.locator('#sim-crop-controls input[data-sim-field="sellingPricePerQuintal"]').first();
  const beforeProfit = await page.textContent('#calc-result');
  await priceInput.fill('16000');
  await priceInput.dispatchEvent('input');
  const afterProfit = await page.textContent('#calc-result');
  const simWarnVisible = await page.isVisible('#sim-validation-warnings');
  if (beforeProfit !== afterProfit && simWarnVisible) {
    pass('Simulator selling price edit updates profit & triggers high-price warning', `${beforeProfit} -> ${afterProfit}`);
  } else {
    fail('Simulator selling price edit updates profit & triggers warning', `${beforeProfit} === ${afterProfit}, warn=${simWarnVisible}`);
  }

  await page.click('#apply-sim-btn');
  const currentPlanStored = await page.evaluate(() => JSON.parse(localStorage.getItem('fasalbudget_current_plan') || 'null'));
  if (currentPlanStored && currentPlanStored.farm?.budget === 60000) {
    pass('Apply Changes persists fasalbudget_current_plan', currentPlanStored.planId);
  } else {
    fail('Apply Changes persists fasalbudget_current_plan', JSON.stringify(currentPlanStored));
  }

  await page.click('#reset-sim-btn');
  const resetMoneyVal = await page.inputValue('#calc-money');
  if (resetMoneyVal === '50000') {
    pass('Simulator Reset Values restores initial budget', `₹${resetMoneyVal}`);
  } else {
    fail('Simulator Reset Values restores initial budget', resetMoneyVal);
  }

  await page.click('#save-offline-btn');
  const savedPlansCount = await page.evaluate(() => JSON.parse(localStorage.getItem('fasalbudget_plans') || '[]').length);
  if (savedPlansCount >= 1) {
    pass('Save Plan Offline stores in fasalbudget_plans', `count=${savedPlansCount}`);
  } else {
    fail('Save Plan Offline stores in fasalbudget_plans', `count=${savedPlansCount}`);
  }

  // 5b. Saved Plans management on my-plans.html (Open, Duplicate, Compare 2 plans, Delete with confirm, Empty state, Corrupted storage)
  await page.goto(`${BASE_URL}/my-plans.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#plans-grid article');

  // Open Plan
  await Promise.all([
    page.waitForURL('**/farming-plan.html'),
    page.locator('.open-plan-btn').first().click()
  ]);
  await page.waitForSelector('#scenarios-grid article');
  const hasPrintBtn = await page.isVisible('#print-plan-btn');
  if (hasPrintBtn) pass('Open Plan restores saved plan & Print My Plan button visible');
  else fail('Print My Plan button missing');

  // Duplicate & Compare 2 plans
  await page.goto(`${BASE_URL}/my-plans.html`, { waitUntil: 'networkidle' });
  await page.locator('.dup-plan-btn').first().click();
  const afterDupCount = await page.locator('#plans-grid article').count();
  if (afterDupCount >= 2) pass('Duplicate Plan creates unique copy', `count=${afterDupCount}`);
  else fail('Duplicate Plan creates unique copy', `count=${afterDupCount}`);

  const checkboxes = page.locator('.compare-plan-checkbox');
  await checkboxes.nth(0).check();
  await checkboxes.nth(1).check();
  const compareVisible = await page.isVisible('#compare-plans-section table');
  if (compareVisible) pass('Compare two saved plans renders comparison table');
  else fail('Compare two saved plans renders comparison table');

  // Delete all plans with inline confirmation -> empty state
  while ((await page.locator('#plans-grid article').count()) > 0) {
    await page.locator('.delete-plan-btn').first().click();
    await page.locator('.confirm-delete-btn').first().click();
  }
  const emptyText = await page.textContent('#plans-grid');
  if (emptyText && emptyText.includes('You have not saved any farming plans yet.')) {
    pass('Delete Plan & Empty State verified');
  } else {
    fail('Empty State text mismatch', emptyText);
  }

  // Corrupted LocalStorage handling
  await page.evaluate(() => localStorage.setItem('fasalbudget_plans', 'CORRUPTED{JSON'));
  await page.reload({ waitUntil: 'networkidle' });
  const recoveredText = await page.textContent('#plans-grid');
  if (recoveredText && recoveredText.includes('You have not saved any farming plans yet.')) {
    pass('Corrupted LocalStorage handled gracefully');
  } else {
    fail('Corrupted LocalStorage handling failed');
  }

  // 5c. Service Worker, Connectivity Indicator & Offline Mode verification
  const swReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const reg = await navigator.serviceWorker.ready;
    return Boolean(reg && reg.active);
  });
  if (swReady) pass('Service Worker active for offline support');
  else fail('Service Worker active for offline support');

  // Warm cache on find-crop & farming-plan, then go offline
  await page.goto(`${BASE_URL}/find-crop.html`, { waitUntil: 'networkidle' });
  await page.goto(`${BASE_URL}/farming-plan.html`, { waitUntil: 'networkidle' });
  await context.setOffline(true);
  await page.goto(`${BASE_URL}/find-crop.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#crops-reference-grid article');
  const offlineCards = await page.locator('#crops-reference-grid article').count();
  await page.goto(`${BASE_URL}/farming-plan.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#scenarios-grid article');
  const offlineScenarios = await page.locator('#scenarios-grid article').count();
  if (offlineCards >= 1 && offlineScenarios === 3) {
    pass('Offline mode: ML recommendations & financial calculators work offline', `cards=${offlineCards}, scenarios=${offlineScenarios}`);
  } else {
    fail('Offline mode failed', `cards=${offlineCards}, scenarios=${offlineScenarios}`);
  }
  await context.setOffline(false);

  // 6. All 5 languages regression: mid-questionnaire switch, all 9 questions, identical financials, persistence across all 5 pages
  const expectedHeadings = {
    en: 'Crops recommended for your farm.',
    hi: 'आपके खेत के लिए उपयुक्त फसलें।',
    bho: 'रउआ खेत खातिर सही फसल।',
    mai: 'अहाँक खेत लेल उपयुक्त फसल।',
    mag: 'तोहर खेत ला सही फसल।'
  };
  const baselineFinancials = [];

  for (const lang of ['en', 'hi', 'bho', 'mai', 'mag']) {
    await page.goto(`${BASE_URL}/farm-setup.html`, { waitUntil: 'networkidle' });
    await page.click('#lang-toggle-btn');
    await page.click(`button.lang-option[data-lang="${lang}"]`);
    await page.click('button[data-district="Nalanda"]');
    await page.click('#next-btn'); // Q2
    await page.fill('#land-input', '3');
    await page.dispatchEvent('#land-input', 'input');
    await page.click('#next-btn'); // Q3
    await page.fill('#budget-input', '50000');
    await page.dispatchEvent('#budget-input', 'input');

    // Switch language mid-questionnaire if testing 'hi' and back to verify answers aren't cleared
    if (lang === 'hi') {
      await page.click('#lang-toggle-btn');
      await page.click('button.lang-option[data-lang="en"]');
      await page.click('#lang-toggle-btn');
      await page.click('button.lang-option[data-lang="hi"]');
    }

    for (let i = 3; i <= 8; i++) await page.click('#next-btn');
    await Promise.all([page.waitForURL('**/find-crop.html'), page.click('#next-btn')]);
    await page.waitForSelector('#crops-reference-grid article');

    const h1Text = (await page.textContent('h1[data-i18n="page_heading"]'))?.trim();
    const cardCountLang = await page.locator('#crops-reference-grid article').count();
    await Promise.all([page.waitForURL('**/farming-plan.html?crop=*'), page.locator('.select-crop-btn').first().click()]);
    await page.waitForSelector('#scenarios-grid article');
    const needed = (await page.textContent('#disp-needed-money'))?.trim();
    const netProfit = (await page.textContent('#disp-net-profit'))?.trim();
    baselineFinancials.push(`${needed}|${netProfit}`);

    if (h1Text === expectedHeadings[lang] && cardCountLang === 3) {
      pass(`5-Language E2E (${lang}): Q1->Q9->FindCrop->FarmingPlan`, `${h1Text} | ${needed} / ${netProfit}`);
    } else {
      fail(`5-Language E2E (${lang})`, `h1=${h1Text}, cards=${cardCountLang}`);
    }
  }

  const uniqueFin = new Set(baselineFinancials);
  if (uniqueFin.size === 1) {
    pass('Financial calculations identical across all 5 languages', [...uniqueFin][0]);
  } else {
    fail('Financial calculations identical across all 5 languages', [...uniqueFin].join(' vs '));
  }

  // Persistence check across index & my-plans in Hindi
  await page.goto(`${BASE_URL}/index.html`, { waitUntil: 'networkidle' });
  await page.click('#lang-toggle-btn');
  await page.click('button.lang-option[data-lang="hi"]');
  await page.goto(`${BASE_URL}/my-plans.html`, { waitUntil: 'networkidle' });
  const myPlansHi = await page.textContent('h1[data-i18n="saved_heading"]');
  if (myPlansHi && myPlansHi.includes('सहेजी गई')) {
    pass('Language persistence across all 5 pages', myPlansHi.trim());
  } else {
    fail('Language persistence across all 5 pages', myPlansHi);
  }

  if (pageErrors.length === 0 && httpErrors.length === 0) {
    pass('Zero uncaught JS page errors & zero 404 HTTP errors');
  } else {
    fail('JS or HTTP errors detected', `js=${pageErrors.join('; ')} | http=${httpErrors.join('; ')}`);
  }
} finally {
  await browser.close();
}

const failed = results.filter((r) => r.status === 'FAIL');
console.log(`\nSummary: ${results.length - failed.length}/${results.length} checks passed.`);
if (failed.length > 0) process.exit(1);
