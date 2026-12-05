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

  // 1. Check all 5 pages load with HTTP 200 and no horizontal overflow on desktop & mobile
  const pages = ['/index.html', '/farm-setup.html', '/find-crop.html', '/farming-plan.html', '/my-plans.html'];
  for (const p of pages) {
    const resp = await page.goto(`${BASE_URL}${p}`, { waitUntil: 'domcontentloaded' });
    if (resp && resp.status() === 200) pass(`Load ${p}`, 'HTTP 200');
    else fail(`Load ${p}`, `HTTP ${resp ? resp.status() : 'no response'}`);

    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    if (!overflow) pass(`Mobile no-overflow ${p}`, '390x844');
    else fail(`Mobile no-overflow ${p}`, 'Horizontal overflow detected at 390px');
    await page.setViewportSize({ width: 1280, height: 800 });
  }

  // 2. Test questionnaire persistence on farm-setup.html -> find-crop.html
  await page.goto(`${BASE_URL}/farm-setup.html`, { waitUntil: 'networkidle' });
  await page.click('button[data-district="Patna"]');
  await page.click('#next-btn'); // Q2
  await page.fill('#land-input', '4');
  await page.dispatchEvent('#land-input', 'input');
  await page.click('#next-btn'); // Q3
  await page.fill('#budget-input', '40000');
  await page.dispatchEvent('#budget-input', 'input');
  for (let i = 3; i <= 8; i++) {
    await page.click('#next-btn');
  }
  await Promise.all([
    page.waitForURL('**/find-crop.html'),
    page.click('#next-btn')
  ]);
  await page.waitForSelector('#crops-reference-grid article');

  const storedFarm = await page.evaluate(() => JSON.parse(localStorage.getItem('fasalbudget_farm') || 'null'));
  if (storedFarm && storedFarm.district === 'Patna' && storedFarm.landArea === 4 && storedFarm.budget === 40000) {
    pass('Questionnaire persistence (fasalbudget_farm)', JSON.stringify({ district: storedFarm.district, landArea: storedFarm.landArea, budget: storedFarm.budget, season: storedFarm.season }));
  } else {
    fail('Questionnaire persistence (fasalbudget_farm)', JSON.stringify(storedFarm));
  }

  // 3. Verify find-crop.html renders farmer summary, 8 crop cards, 8 comparison rows, and no fake AI scores
  const summaryText = await page.textContent('#farm-summary-pill');
  if (summaryText && summaryText.includes('Patna') && summaryText.includes('4 Acres') && summaryText.includes('40,000')) {
    pass('Find-crop farmer summary pill', summaryText.trim());
  } else {
    fail('Find-crop farmer summary pill', summaryText);
  }

  const cardCount = await page.locator('#crops-reference-grid article').count();
  const rowCount = await page.locator('#compare-tbody tr').count();
  if (cardCount === 8 && rowCount === 8) {
    pass('Find-crop dataset rendering', `${cardCount} crop cards, ${rowCount} comparison rows`);
  } else {
    fail('Find-crop dataset rendering', `cards=${cardCount}, rows=${rowCount}`);
  }

  const bodyText = await page.textContent('body');
  if (!bodyText.includes('Good choice') && !bodyText.includes('top 3 matching')) {
    pass('No fake AI suitability claims on find-crop.html');
  } else {
    fail('Fake AI suitability claim detected on find-crop.html');
  }

  // 4. Language persistence check (switch to Hindi on find-crop.html and reload)
  await page.click('#lang-toggle-btn');
  await page.click('button.lang-option[data-lang="hi"]');
  await page.reload({ waitUntil: 'networkidle' });
  const headingHi = await page.textContent('h1[data-i18n="page_heading"]');
  const langStored = await page.evaluate(() => localStorage.getItem('fasalbudget_lang'));
  if (langStored === 'hi' && headingHi && headingHi.includes('बिहार')) {
    pass('Hindi language persistence', headingHi.trim());
  } else {
    fail('Hindi language persistence', `lang=${langStored}, heading=${headingHi}`);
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
