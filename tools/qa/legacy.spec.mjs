import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile, mkdir } from 'node:fs/promises';

const docs = new URL('../../docs/', import.meta.url);
const old = 'https://sinaida-space.github.io';
const current = 'https://wilis-veil.sinaida.eu';

async function fixture(page, { blockScript = false } = {}) {
  const requests = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.route(`${current}/**`, (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="en"><title>Destination</title><h1>Destination</h1></html>' }));
  await page.route(`${old}/**`, async (route) => {
    const url = new URL(route.request().url());
    let file = url.pathname.startsWith('/wilis-veil/') ? url.pathname.slice('/wilis-veil/'.length) : '';
    if (!file) file = 'index.html';
    if (blockScript && file === 'redirect.js') return route.abort('blockedbyclient');
    const types = { css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', woff2: 'font/woff2', html: 'text/html' };
    let body;
    try { body = await readFile(new URL(encodeURIComponent(file), docs)); }
    catch { body = await readFile(new URL('404.html', docs)); file = '404.html'; }
    await route.fulfill({ contentType: types[file.split('.').pop()] || 'text/plain', body });
  });
  return requests;
}

for (const [path, destination] of [
  ['/wilis-veil/', '/'],
  ['/wilis-veil', '/'],
  ['/wilis-veil/index.html', '/'],
  ['/wilis-veil/theatre.html?mode=light#scene-8', '/theatre.html?mode=light#scene-8'],
  ['/wilis-veil/?p=theatre.html#scene-8', '/?p=theatre.html#scene-8'],
  ['/wilis-veil/missing/deep.html?next=https://example.com/#test', '/'],
  ['/wilis-veil//example.com/', '/'],
]) {
  test(`legacy address ${path}`, async ({ page }) => {
    await fixture(page);
    await page.goto(old + path);
    await expect(page).toHaveURL(current + destination);
  });
}

test('redirect cannot run from another origin or another project path', async ({ page }) => {
  await fixture(page);
  await page.goto(old + '/another-project/');
  await expect(page).toHaveURL(old + '/another-project/');
  await expect(page.locator('h1')).toHaveText('Wili’sVeil');
  await page.route(`${current}/**`, async (route) => route.fulfill({ contentType: 'text/html', body: await readFile(new URL('index.html', docs)) }));
  await page.route(`${current}/wilis-veil/redirect.js`, async (route) => route.fulfill({ contentType: 'text/javascript', body: await readFile(new URL('redirect.js', docs)) }));
  await page.goto(current + '/');
  await expect(page).toHaveURL(current + '/');
  await expect(page.locator('h1')).toHaveText('Wili’sVeil');
});

test('Back returns to the preceding site without a redirect loop', async ({ page }) => {
  await fixture(page);
  await page.route('https://previous.example/**', (route) => route.fulfill({ contentType: 'text/html', body: '<title>Previous</title>' }));
  await page.goto('https://previous.example/');
  await page.goto(old + '/wilis-veil/theatre.html#scene-8');
  await expect(page).toHaveURL(current + '/theatre.html#scene-8');
  await page.goBack();
  await expect(page).toHaveURL('https://previous.example/');
});

test('all chapter entry points work with JavaScript disabled', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await fixture(page);
  const { readdir } = await import('node:fs/promises');
  for (const file of (await readdir(docs)).filter((file) => file.endsWith('.html'))) {
    await page.goto(`${old}/wilis-veil/${file}`);
    const target = file === 'index.html' || file === '404.html' ? '/' : '/' + file;
    await expect(page).toHaveURL(current + target);
  }
  await context.close();
});

test('fallback is accessible, has no tracking, and fits small and short viewports', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'phone') {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  }
  const requests = await fixture(page, { blockScript: true });
  await page.goto(old + '/wilis-veil/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('main p').first()).toHaveText('The story continues at a new address.');
  await expect(page.getByRole('link', { name: 'Enter Wili’s Veil →' })).toHaveAttribute('href', current + '/');
  await expect(page.getByRole('link', { name: 'Privacy', exact: true })).toHaveAttribute('href', current + '/privacy.html');
  for (const viewport of [{ width: 320, height: 640 }, { width: 375, height: 667 }, { width: 1024, height: 320 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    for (const link of await page.getByRole('link').all()) {
      const box = await link.boundingBox();
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    const title = await page.locator('h1').boundingBox();
    const invitation = await page.locator('.invitation').boundingBox();
    const overlap = Math.min(title.x + title.width, invitation.x + invitation.width) > Math.max(title.x, invitation.x)
      && Math.min(title.y + title.height, invitation.y + invitation.height) > Math.max(title.y, invitation.y);
    expect(overlap).toBe(false);
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(result.violations).toEqual([]);
  }
  await page.keyboard.press('Tab');
  await expect(page.locator('.enter')).toBeFocused();
  expect(await page.locator('.enter').evaluate((node) => getComputedStyle(node).outlineStyle)).toBe('solid');
  expect(await page.context().cookies()).toEqual([]);
  expect(await page.evaluate(() => ({ local: localStorage.length, session: sessionStorage.length }))).toEqual({ local: 0, session: 0 });
  expect(requests.every((url) => new URL(url).origin === old)).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.locator('h1').evaluate((node) => getComputedStyle(node).animationName)).toBe('none');
  if (process.env.PREVIEW_OUTPUT_DIR && testInfo.project.name === 'desktop') {
    await page.locator('.enter').evaluate((node) => node.blur());
    await mkdir(process.env.PREVIEW_OUTPUT_DIR, { recursive: true });
    for (const [name, viewport] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 375, height: 667 }]]) {
      await page.setViewportSize(viewport);
      await page.screenshot({ path: `${process.env.PREVIEW_OUTPUT_DIR}/legacy-${name}.png`, fullPage: true });
    }
  }
  await page.locator('.enter').click();
  await expect(page).toHaveURL(current + '/');
});
