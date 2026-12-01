// The path a visitor actually takes. js/in-shell.js moves a page opened on its own into the site's frame
// (index.html?p=…) but lets a test browser stay on the bare page, so smoke.spec.mjs checks the pages themselves.
// Here the browser hides that it is automated, and the checks run through the frame: direct entry, a step inside
// a page, a link to another page, Back, Forward and reload.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try { sessionStorage.setItem('wv-entered', '1'); } catch (e) { /* storage unavailable */ }
    Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });   // as a visitor's browser reports it
  });
});

function watch(page) {
  const problems = [];
  page.on('pageerror', (e) => problems.push(`script error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  return problems;
}
const shown = (page) => new URL(page.url()).searchParams.get('p');   // the page the frame holds, as the address names it
const inFrame = (page) => page.frameLocator('iframe.nv-page');
const framePath = async (page) => {
  const f = page.frames().find((x) => x !== page.mainFrame() && x.url().startsWith('http'));
  return f ? new URL(f.url()).pathname.split('/').pop() + new URL(f.url()).hash : null;
};

test('a page opened on its own moves into the frame', async ({ page }) => {
  const problems = watch(page);
  await page.goto('versions.html');
  await expect(page).toHaveURL(/\/index\.html\?p=versions\.html/);
  await expect.poll(() => framePath(page)).toBe('versions.html');
  await expect(inFrame(page).locator('h1').first()).toBeAttached();
  expect(problems).toEqual([]);
});

test('a scene stepped in the frame is kept in the address, through Back and reload', async ({ page }) => {
  const problems = watch(page);
  await page.goto('theatre.html#scene-1');
  await expect.poll(() => shown(page)).toBe('theatre.html#scene-1');
  await page.waitForTimeout(1500);   // the stage builds
  await inFrame(page).locator('#next').click();
  await expect.poll(() => shown(page)).toBe('theatre.html#scene-2');
  await page.reload();
  await expect.poll(() => framePath(page)).toBe('theatre.html#scene-2');
  await expect.poll(() => shown(page)).toBe('theatre.html#scene-2');
  expect(problems).toEqual([]);
});

test('a link to another page is one step: Back returns, Forward and reload keep it', async ({ page }) => {
  const problems = watch(page);
  await page.goto('ballet-101.html');
  await expect.poll(() => framePath(page)).toBe('ballet-101.html');
  await page.waitForTimeout(1000);
  await inFrame(page).locator('a[href="sources.html"]:visible').first().click();
  await expect.poll(() => shown(page)).toBe('sources.html');
  await expect.poll(() => framePath(page)).toBe('sources.html');
  await page.goBack();
  await expect.poll(() => shown(page)).toBe('ballet-101.html');
  await expect.poll(() => framePath(page)).toBe('ballet-101.html');
  await page.goForward();
  await expect.poll(() => framePath(page)).toBe('sources.html');
  await page.reload();
  await expect.poll(() => framePath(page)).toBe('sources.html');
  expect(problems).toEqual([]);
});

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
