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

  // 1. All 5 pages load + no mobile horizontal overflow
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

  // 2. Rabi questionnaire -> personalised top 3 recommendations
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

  const rabiCards = await page.locator('#crops-reference-grid article').evaluateAll((els) => els.map((e) => e.getAttribute('data-crop-card')));
  const rabiRows = await page.locator('#compare-tbody tr').count();
  const notesText = await page.textContent('#engine-notes-banner');
  if (rabiCards.length === 3 && !rabiCards.includes('paddy') && !rabiCards.includes('moong')) {
    pass('Rabi top 3 compatible crops (excludes paddy & moong)', rabiCards.join(', '));
  } else {
    fail('Rabi top 3 compatible crops', `cards=${rabiCards.join(', ')}`);
  }
  if (rabiRows >= 3) {
    pass('Crop comparison table populated', `${rabiRows} compatible rows`);
  } else {
    fail('Crop comparison table populated', `rows=${rabiRows}`);
  }
  if (notesText && notesText.includes('₹6,000')) {
    pass('15% emergency reserve displayed', '₹6,000 of ₹40,000');
  } else {
    fail('15% emergency reserve displayed', notesText);
  }

  // 3. Kharif flooded farm -> recommendations change appropriately
  await page.evaluate(() => {
    localStorage.setItem('fasalbudget_farm', JSON.stringify({
      district: 'Darbhanga', landArea: 2, budget: 60000,
      season: 'kharif', soil: 'clay', water: 'plenty', flood: 'yes', drainage: 'slow', goal: 'balanced'
    }));
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('#crops-reference-grid article');
  const kharifCards = await page.locator('#crops-reference-grid article').evaluateAll((els) => els.map((e) => e.getAttribute('data-crop-card')));
  if (kharifCards.includes('paddy') && !kharifCards.includes('wheat') && !kharifCards.includes('mustard')) {
    pass('Kharif flooded farm changes recommendations', kharifCards.join(', '));
  } else {
    fail('Kharif flooded farm changes recommendations', `cards=${kharifCards.join(', ')}`);
  }

  // 4. Unknown agricultural inputs handled honestly
  await page.evaluate(() => {
    localStorage.setItem('fasalbudget_farm', JSON.stringify({
      district: 'Gaya', landArea: 3, budget: 50000,
      season: 'rabi', soil: 'unknown', water: 'unknown', flood: 'unknown', drainage: 'unknown', goal: 'balanced'
    }));
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('#crops-reference-grid article');
  const unknownBanner = await page.textContent('#engine-notes-banner');
  if (unknownBanner && unknownBanner.toLowerCase().includes('unknown conditions')) {
    pass('Unknown agricultural inputs disclosed honestly');
  } else {
    fail('Unknown agricultural inputs disclosed honestly', unknownBanner);
  }

  // 5. Select a crop -> persists in fasalbudget_selected_crop & updates farming-plan.html
  const firstCropId = await page.locator('#crops-reference-grid article').first().getAttribute('data-crop-card');
  await Promise.all([
    page.waitForURL('**/farming-plan.html?crop=*'),
    page.locator('.select-crop-btn').first().click()
  ]);
  await page.waitForLoadState('networkidle');
  const selectedStored = await page.evaluate(() => JSON.parse(localStorage.getItem('fasalbudget_selected_crop') || 'null'));
  const planSubtitle = await page.textContent('#plan-summary-subtitle');
  if (selectedStored && selectedStored.cropId === firstCropId && planSubtitle && planSubtitle.includes('Gaya District')) {
    pass('Crop selection persists to farming-plan.html', `${firstCropId} -> ${planSubtitle.trim()}`);
  } else {
    fail('Crop selection persists to farming-plan.html', `stored=${JSON.stringify(selectedStored)}, subtitle=${planSubtitle}`);
  }

  // 6. Hindi language persistence across reload
  await page.goto(`${BASE_URL}/find-crop.html`, { waitUntil: 'networkidle' });
  await page.click('#lang-toggle-btn');
  await page.click('button.lang-option[data-lang="hi"]');
  await page.reload({ waitUntil: 'networkidle' });
  const headingHi = await page.textContent('h1[data-i18n="page_heading"]');
  const langStored = await page.evaluate(() => localStorage.getItem('fasalbudget_lang'));
  if (langStored === 'hi' && headingHi && headingHi.includes('फसल')) {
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
