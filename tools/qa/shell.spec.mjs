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

test('a direct link with query parameters (UTM / fbclid) opens the right page, not the fallback', async ({ page }) => {
  const problems = watch(page);
  await page.goto('versions.html?utm_source=telegram&fbclid=abc123');
  await expect(page).toHaveURL(/\/index\.html\?p=versions\.html/);
  await expect.poll(() => framePath(page)).toBe('versions.html');
  await expect(inFrame(page).locator('h1').first()).toContainText('Versions');
  expect(problems).toEqual([]);
});

test('a scene stepped in the frame is kept in the address, through Back and reload', async ({ page }) => {
  test.setTimeout(90_000);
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
  await page.waitForTimeout(1500);   // let the frame settle after Forward: a reload within milliseconds restores the frame's own history entry
  await page.reload();
  await expect.poll(() => framePath(page)).toBe('sources.html');
  expect(problems).toEqual([]);
});

test('the breadcrumb names the chapter and item across key routes', async ({ page }) => {
  const problems = watch(page);
  const cases = [
    ['theatre.html#scene-1', 'Scenes', 'Act I'],
    ['through-the-veil.html', 'Versions & Cast', 'Through the Veil'],
    ['pit.html', 'The Score', 'Orchestra pit'],
    ['another.html', 'Research & Archive', 'From the other side'],
    ['walk.html#rue', '1841 Premiere', 'Rue Le Peletier'],
  ];
  for (const [route, chapter, item] of cases) {
    await page.goto(route);
    await expect.poll(() => shown(page)).toBe(route);
    const here = page.locator('.nv-here');
    await expect(here).toContainText(chapter);
    await expect(here).toContainText(item);
  }
  expect(problems).toEqual([]);
});

test('master volume slider updates WVShellAudio and propagates across iframe pages', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'master volume slider is hidden on narrow screens');
  const problems = watch(page);
  await page.goto('index.html?p=versions.html');
  await expect.poll(() => framePath(page)).toBe('versions.html');
  await expect(inFrame(page).locator('.wv-vol')).toBeAttached();

  await page.locator('.nv-bar .nv-vol').fill('65');
  await expect.poll(() => page.evaluate(() => window.WVShellAudio?.getSiteVolume())).toBeCloseTo(0.65, 2);
  await expect(inFrame(page).locator('.wv-vol')).toHaveValue('65');

  await page.locator('.nv-bar .nv-menu').click();
  await page.locator('#menu a[href="another.html"]').click();
  await expect.poll(() => framePath(page)).toBe('another.html');
  await expect(inFrame(page).locator('.wv-vol')).toHaveValue('65');
  expect(problems).toEqual([]);
});

test('gramophone playback and vinyl controls persist across navigation without overlapping iframe', async ({ page }) => {
  const problems = watch(page);
  await page.goto('index.html?p=gramophone.html');
  await expect.poll(() => framePath(page)).toBe('gramophone.html');
  const frame = inFrame(page);
  await expect(frame.locator('#needle')).toBeAttached();

  await frame.locator('#needle').click();
  await expect.poll(() => page.evaluate(() => window.WVShellAudio?.player?.isPlaying())).toBe(true);

  for (const cond of ['clean', 'worn', 'ruined']) {
    await frame.locator(`[data-cond="${cond}"]`).click();
    await expect(frame.locator(`[data-cond="${cond}"]`)).toHaveAttribute('aria-pressed', 'true');
  }
  await frame.locator('#gr-needle').fill('80');
  await frame.locator('#gr-clicks').fill('25');

  await page.locator('.nv-bar .nv-menu').click();
  await page.locator('#menu a[href="versions.html"]').click();
  await expect.poll(() => framePath(page)).toBe('versions.html');

  const player = page.locator('#nv-player');
  await expect(player).toBeVisible();
  expect(await page.evaluate(() => window.WVShellAudio?.player?.isPlaying())).toBe(true);

  const rects = await page.evaluate(() => {
    const f = document.querySelector('iframe.nv-page')?.getBoundingClientRect();
    const p = document.querySelector('#nv-player')?.getBoundingClientRect();
    return f && p ? { iframeBottom: f.bottom, playerTop: p.top } : null;
  });
  expect(rects).not.toBeNull();
  expect(rects.iframeBottom).toBeLessThanOrEqual(rects.playerTop + 1);
  expect(problems).toEqual([]);
});

test('mobile 375x667 under 6x CPU throttling navigates key routes without errors', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'viewport and CPU throttling are set explicitly here');
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript(() => sessionStorage.setItem('wv-veil', '1'));
  const problems = watch(page);
  const client = await page.context().newCDPSession(page);
  await client.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  try {
    for (const route of ['index.html', 'theatre.html#scene-1', 'walk.html#hall', 'ballet-101.html', 'gramophone.html']) {
      await page.goto(route, { waitUntil: 'load' });
      await page.waitForTimeout(800);
      if (route !== 'index.html') {
        await expect.poll(() => framePath(page)).toBe(route);
      }
    }
  } finally {
    await client.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  }
  expect(problems).toEqual([]);
});

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
