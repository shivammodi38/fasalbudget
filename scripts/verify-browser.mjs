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
  page.on('pageerror', (err) => pageErrors.push(err.message));

  // 1. All 5 pages load + no horizontal overflow at 360px & 390px
  const pages = ['/index.html', '/farm-setup.html', '/find-crop.html', '/farming-plan.html', '/my-plans.html'];
  for (const p of pages) {
    const resp = await page.goto(`${BASE_URL}${p}`, { waitUntil: 'domcontentloaded' });
    if (resp && resp.status() === 200) pass(`Load ${p}`, 'HTTP 200');
    else fail(`Load ${p}`, `HTTP ${resp ? resp.status() : 'no response'}`);

    for (const width of [360, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      if (!overflow) pass(`Mobile no-overflow ${p} (${width}px)`);
      else fail(`Mobile no-overflow ${p} (${width}px)`, 'Horizontal overflow detected');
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

  // 4. Edit shopping list cost -> updates total & Section A money needed
  const beforeNeeded = await page.textContent('#disp-needed-money');
  const firstShop = page.locator('#shopping-list input.shop-cost').first();
  const origSeedVal = Number(await firstShop.inputValue());
  await firstShop.fill(String(origSeedVal + 1000));
  await firstShop.dispatchEvent('input');
  const afterNeeded = await page.textContent('#disp-needed-money');
  if (beforeNeeded !== afterNeeded) {
    pass('Shopping cost edit updates Section A & total', `${beforeNeeded} -> ${afterNeeded}`);
  } else {
    fail('Shopping cost edit updates Section A & total', `${beforeNeeded} === ${afterNeeded}`);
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
  await priceInput.fill('9000');
  await priceInput.dispatchEvent('input');
  const afterProfit = await page.textContent('#calc-result');
  if (beforeProfit !== afterProfit) {
    pass('Simulator selling price edit updates profit', `${beforeProfit} -> ${afterProfit}`);
  } else {
    fail('Simulator selling price edit updates profit', `${beforeProfit} === ${afterProfit}`);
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

  // 6. Language persistence across farming-plan.html
  await page.click('#lang-toggle-btn');
  await page.click('button.lang-option[data-lang="hi"]');
  await page.reload({ waitUntil: 'networkidle' });
  const hiHeading = await page.textContent('h1[data-i18n="plan_heading"]');
  if (hiHeading && hiHeading.includes('खेती की योजना')) {
    pass('Hindi language persistence on farming-plan.html', hiHeading.trim());
  } else {
    fail('Hindi language persistence on farming-plan.html', hiHeading);
  }

  if (pageErrors.length === 0) {
    pass('Zero uncaught JS page errors');
  } else {
    fail('Uncaught JS page errors', pageErrors.join('; '));
  }
} finally {
  await browser.close();
}

const failed = results.filter((r) => r.status === 'FAIL');
console.log(`\nSummary: ${results.length - failed.length}/${results.length} checks passed.`);
if (failed.length > 0) process.exit(1);
