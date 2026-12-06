/* Run against a local server: BASE_URL=http://127.0.0.1:3100 npm run test:browser. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const base = process.env.BASE_URL || 'http://127.0.0.1:3100';
const output = path.resolve('.pipeline/browser');
const candidates = [process.env.BROWSER_EXECUTABLE, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].filter(Boolean);
const executablePath = candidates.find(candidate => fs.existsSync(candidate));
const routes = ['/', '/courses', '/login', '/register', '/forgot-password', '/about', '/contact'];
const results = [];

async function checkPage(page, route, width, theme = 'light') {
  const errors = [];
  const onError = error => errors.push(error.message);
  page.on('pageerror', onError);
  try {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 });
    const response = await page.goto(base + route, { waitUntil: 'networkidle' });
    assert.equal(response.status(), 200, `${route} HTTP`);
    await page.evaluate(theme => { localStorage.setItem('theme', theme); document.documentElement.classList.toggle('dark', theme === 'dark'); }, theme);
    // Let color transitions settle before measuring contrast after a theme change.
    await page.waitForTimeout(300);
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    const a11y = await page.evaluate(async () => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } }));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    const violations = a11y.violations.map(item => ({ id: item.id, impact: item.impact, nodes: item.nodes.map(node => ({ target: node.target, summary: node.failureSummary })) }));
    const result = { route, width, theme, overflow, errors, violations };
    results.push(result);
    assert.equal(overflow, false, `${route} horizontal overflow at ${width}`);
    assert.deepEqual(errors, [], `${route} runtime errors`);
    assert.deepEqual(violations, [], `${route} accessibility violations`);
    if (route === '/' || route === '/login' || route === '/courses') {
      await page.screenshot({ path: path.join(output, `${route === '/' ? 'home' : route.slice(1)}-${width}-${theme}.png`), fullPage: route === '/' });
    }
  } finally { page.off('pageerror', onError); }
}

async function interactions(page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.locator('#hero-search').fill('React');
  await page.getByRole('button', { name: 'Tìm khóa học', exact: true }).click();
  await page.waitForURL('**/courses?search=React');
  await page.waitForFunction(() => document.querySelector('#course-search')?.value === 'React');
  const select = page.locator('#course-category');
  await page.waitForFunction(() => document.querySelectorAll('#course-category option').length > 1);
  const options = await select.locator('option').evaluateAll(nodes => nodes.map(node => node.value).filter(Boolean));
  assert.equal(new Set(options).size, options.length, 'Category options must not repeat');
  assert.ok(options.length > 0, 'Sample catalog supplies categories');
  await select.selectOption(options[0]);
  assert.equal(await select.inputValue(), options[0], 'Category can change after URL search');
  await page.getByRole('button', { name: 'Xóa tất cả bộ lọc' }).click();
  assert.equal(await select.inputValue(), '');
  assert.equal(await page.locator('#course-search').inputValue(), '');
  await page.locator('#course-search').fill('zzzz-no-course-matches-9876');
  await page.getByText('Chưa tìm thấy khóa học phù hợp', { exact: false }).waitFor();
  await page.goto(base + '/login', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Hiện mật khẩu', exact: true }).click();
  assert.equal(await page.locator('input[autocomplete="current-password"]').getAttribute('type'), 'text');
  await page.getByRole('button', { name: 'Ẩn mật khẩu', exact: true }).click();
  assert.equal(await page.locator('input[autocomplete="current-password"]').getAttribute('type'), 'password');
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Mở menu điều hướng' }).click();
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto');
  results.push({ interactions: 'search, unique categories, change/reset filters, empty result, password visibility, mobile menu Escape, reduced motion', passed: true });
}

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  const page = await browser.newPage();
  page.setDefaultTimeout(20000);
  page.setDefaultNavigationTimeout(60000);
  try {
    for (const width of [360, 390, 1440]) for (const route of routes) await checkPage(page, route, width);
    await checkPage(page, '/', 390, 'dark');
    await checkPage(page, '/courses', 1440, 'dark');
    await interactions(page);
    console.log(`PASS: ${results.length} browser checks. External login/payment operations were not attempted.`);
  } catch (error) {
    results.push({ failure: error.message });
    await page.screenshot({ path: path.join(output, 'failure.png'), fullPage: true }).catch(() => {});
    console.error(error);
    process.exitCode = 1;
  } finally {
    fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2));
    await browser.close();
  }
})();
