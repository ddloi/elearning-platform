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

async function checkRouteHealth(page, route, width, expectedStatus = 200, theme = 'light') {
  const errors = [];
  const onError = error => errors.push(error.message);
  page.on('pageerror', onError);
  try {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 });
    const response = await page.goto(base + route, { waitUntil: 'networkidle' });
    assert.equal(response.status(), expectedStatus, `${route} HTTP`);
    await page.evaluate(theme => { localStorage.setItem('theme', theme); document.documentElement.classList.toggle('dark', theme === 'dark'); }, theme);
    await page.waitForTimeout(300);
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    const a11y = await page.evaluate(async () => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } }));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    const violations = a11y.violations.map(item => ({ id: item.id, impact: item.impact, nodes: item.nodes.map(node => ({ target: node.target, summary: node.failureSummary })) }));
    assert.equal(overflow, false, `${route} horizontal overflow at ${width}`);
    assert.deepEqual(errors, [], `${route} runtime errors`);
    assert.deepEqual(violations, [], `${route} accessibility violations`);
    return { route, width, expectedStatus, overflow, errors, violations };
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
  const optionData = await select.locator('option').evaluateAll(nodes =>
    nodes.filter(node => Boolean(node.value)).map(node => ({ value: node.value, label: (node.textContent || '').trim() }))
  );
  const options = optionData.map(item => item.value);
  const labels = optionData.map(item => item.label);
  assert.equal(new Set(options).size, options.length, 'Category options must not repeat');
  assert.equal(new Set(labels).size, labels.length, 'Category labels must not repeat');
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
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  results.push({ interactions: 'search, unique categories & labels, change/reset filters, empty result, password visibility, mobile menu Escape, reduced motion', passed: true });
}

async function extendedScenarios(page) {
  const errors = [];
  const onError = error => errors.push(error.message);
  page.on('pageerror', onError);
  try {
    // 1. Course detail health & axe check
    await checkRouteHealth(page, '/courses/react-nextjs-masterclass', 1440);

    // 2. Favorite heart toggle & reload persistence
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(base + '/courses', { waitUntil: 'networkidle' });
    const firstFav = page.locator('button[aria-label^="Lưu khóa học "]').first();
    const favLabel = await firstFav.getAttribute('aria-label');
    assert.ok(favLabel, 'Favorite button should exist on course cards');
    const courseTitlePart = favLabel.replace('Lưu khóa học ', '');
    await firstFav.click();
    const savedBtn = page.getByRole('button', { name: `Bỏ lưu khóa học ${courseTitlePart}`, exact: true });
    await savedBtn.waitFor();
    assert.equal(await savedBtn.getAttribute('aria-pressed'), 'true');
    await page.reload({ waitUntil: 'networkidle' });
    await savedBtn.waitFor();
    assert.equal(await savedBtn.getAttribute('aria-pressed'), 'true');
    await savedBtn.click();
    await page.getByRole('button', { name: `Lưu khóa học ${courseTitlePart}`, exact: true }).waitFor();

    // 3. Guest checkout enabled CTA redirects to /login?redirect=...
    await page.goto(base + '/checkout/react-nextjs-masterclass', { waitUntil: 'networkidle' });
    const checkoutBtn = page.getByRole('button', { name: 'Đăng nhập để ghi danh', exact: true });
    await checkoutBtn.waitFor();
    assert.equal(await checkoutBtn.isDisabled(), false, 'Guest checkout button must be enabled');
    await checkoutBtn.click();
    await page.waitForURL('**/login?redirect=%2Fcheckout%2Freact-nextjs-masterclass');

    // 4. Free lesson preview: health, guest back-link, Theater mode (T), Shortcuts (?)
    await checkRouteHealth(page, '/learn/react-nextjs-masterclass/react-nextjs-masterclass-bai-2', 1440);
    const backHref = await page.getByRole('link', { name: 'Về trang khóa học' }).getAttribute('href');
    assert.equal(backHref, '/courses/react-nextjs-masterclass');
    await page.locator('h2').first().click();
    await page.keyboard.press('t');
    assert.equal(await page.locator('[data-theater-mode]').getAttribute('data-theater-mode'), 'true');
    await page.keyboard.press('t');
    assert.equal(await page.locator('[data-theater-mode]').getAttribute('data-theater-mode'), 'false');
    await page.keyboard.press('?');
    await page.getByRole('dialog').waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'hidden' });

    // 5. Command Palette (Ctrl+K) + live search + axe-core + Escape
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.keyboard.press('Control+k');
    await page.getByRole('dialog').waitFor();
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    const cmdA11y = await page.evaluate(async () => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } }));
    assert.deepEqual(cmdA11y.violations, [], 'CommandPalette dialog accessibility violations');
    await page.getByRole('combobox').fill('React');
    await page.locator('#command-palette-listbox [role="option"]').filter({ hasText: 'React' }).first().waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'hidden' });

    // 6. Custom 404 page
    await checkRouteHealth(page, '/khong-ton-tai-404', 1440, 404);
    await page.getByText('Không tìm thấy trang này', { exact: false }).waitFor();

    // 7. Empty /login and /register submission stays safe
    await page.goto(base + '/login', { waitUntil: 'networkidle' });
    await page.locator('form button[type="submit"]').click();
    assert.ok(page.url().includes('/login'));
    await page.goto(base + '/register', { waitUntil: 'networkidle' });
    await page.locator('form button[type="submit"]').click();
    assert.ok(page.url().includes('/register'));

    assert.deepEqual(errors, [], 'Extended scenarios runtime errors');
    results.push({ extendedScenarios: 'course detail, favorite persistence, guest checkout redirect, free lesson theater/shortcuts, command palette, custom 404, auth validation', passed: true });
  } finally {
    page.off('pageerror', onError);
  }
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
    await extendedScenarios(page);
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
