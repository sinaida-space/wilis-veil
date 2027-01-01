import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { exhibitionPages } from '../site.mjs';

test.use({ reducedMotion: 'reduce' });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('wv-entered','1');
    sessionStorage.setItem('wv-veil','1');
    localStorage.setItem('wv-sound','off');
  });
});
const shell = (page, path = '') => page.goto('index.html' + (path ? '?p=' + encodeURIComponent(path) : ''));
const frame = page => page.frameLocator('.nv-page');
const dialog = page => page.locator('#my-guide');
const open = page => page.locator('.nv-r .guide-open').click();

test('search a gesture, keep its address, read quietly and clear personal data', async ({page}) => {
  await shell(page);
  await page.locator('#ov:not([hidden])').waitFor();
  expect(await page.evaluate(() => performance.getEntriesByType('resource').some(r => r.name.includes('search-index')))).toBe(false);
  await page.keyboard.press('/');
  const guide = dialog(page);
  const input = guide.getByRole('searchbox');
  await input.fill('Šabasevičius');
  await expect(guide.locator('.mg-result[href*="reading-sabasevicius"]')).toBeVisible();
  await input.fill('10.3406/litts.1974.1077');
  await expect(guide.locator('.mg-result').first()).toHaveAttribute('href','sources.html#reading-andre-acquier-1974');
  await input.fill('daisy');
  await guide.locator('.mg-result[href="gestures.html#daisy"]').click();
  await expect(frame(page).locator('#daisy')).toBeInViewport();
  await frame(page).locator('#daisy summary').first().press('Control+k');
  await expect(guide.locator('.mg-current')).toContainText('He loves me');
  await guide.locator('[data-cite]').click();
  await expect(guide.locator('textarea')).toHaveValue(/gestures\.html#daisy/);
  await guide.locator('[data-save]').click();
  await guide.locator('[data-quiet]').click();
  await expect(guide.locator('article')).toContainText('Giselle');
  await page.keyboard.press('Escape');
  await page.reload();
  await frame(page).locator('#daisy').waitFor();
  await open(page);
  await guide.locator('[data-panel=saved]').click();
  await expect(guide.locator('.mg-row a')).toHaveAttribute('href','gestures.html#daisy');
  await guide.locator('a[href="privacy.html"]').last().click();
  await frame(page).locator('#wv-no-remember').check();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('wv-places'))).toBe(null);
  await open(page);
  await guide.locator('[data-panel=saved]').click();
  await expect(guide.locator('.mg-row')).toHaveCount(0);
});

test('a visit opens its stops and remembers them', async ({ page }) => {
  await shell(page);
  await page.locator('.gx-top .guide-open').click();
  const guide = dialog(page);
  await guide.locator('[data-route="0"]').click();
  await guide.locator('a[href="versions.html#khan"]').click();
  await expect(frame(page).locator('#khan')).toBeInViewport();
  await open(page);
  await expect(guide.locator('a[href="versions.html#khan"] i')).toHaveText('✓');
  await expect(guide.locator('[data-route="0"]')).toHaveAttribute('aria-pressed','true');
});

test('the guide works with keyboard and reader controls at quarter width', async ({ page }) => {
  await page.setViewportSize({width:240,height:685});
  await shell(page);
  await page.locator('.gx-top .guide-open').click();
  const guide = dialog(page);
  await guide.locator('[data-panel=places]').click();
  for (const href of exhibitionPages()) await expect(guide.locator('a[href="' + href + '"]')).toHaveCount(1);
  expect(await guide.evaluate(g => g.scrollWidth <= g.clientWidth && g.querySelector('.mg-paper').scrollWidth <= g.clientWidth)).toBe(true);
  const axe = await new AxeBuilder({page}).include('#my-guide').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(axe.violations.filter(v => ['serious','critical'].includes(v.impact)).map(v => v.id)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(guide).not.toBeVisible();
  await expect(page.locator('.gx-top .guide-open')).toBeFocused();
});

test('the scorebook can turn over, unfold and trace a theme in silence', async ({page}) => {
  await page.goto('scorebook.html');
  await page.locator('[data-do=turn]').click();
  await expect(page.locator('[data-sb=back]')).not.toHaveAttribute('inert','');
  await page.locator('[data-do=open]').click();
  await expect(page.locator('[data-do=side]')).toBeVisible();
  await page.locator('[data-do=side]').click();
  await expect(page.locator('[data-do=side]')).toContainText('one');
  await page.locator('.sb-row[data-theme=giselle] a').click();
  await expect(page.locator('#theme-giselle')).toBeVisible();
  expect(await page.evaluate(() => performance.getEntriesByType('resource').some(r => /\/sound(?:-lab)?\.js$/.test(r.name)))).toBe(false);
});

test('the exhibits on gestures and the first night read vertically', async ({page}) => {
  for (const [file, id] of [['gestures', 'ge-track'], ['premiere', 'pr-run']]) {
    await page.goto(file + '.html#' + id);
    const track = page.locator('#' + id);
    await expect(track).toBeInViewport();
    expect(await track.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  }
});

test('the manuscript overlay, gesture disclosures and branch addresses are reversible', async ({page}) => {
  await page.goto('table.html#light-table');
  await page.locator('[data-mt-view=single]').click();
  const overlay = page.locator('[data-mt-toggle]');
  await overlay.click();
  await expect(page.locator('#mt-registration')).toBeVisible();
  await overlay.click();
  await expect(page.locator('#mt-registration')).not.toBeVisible();
  await page.goto('gestures.html');
  await page.locator('[data-depth="1"]').click();
  await expect(page.locator('.ge-study details[open]')).toHaveCount(7);
  await page.locator('[data-depth="0"]').click();
  await expect(page.locator('.ge-study details[open]')).toHaveCount(0);
  await page.goto('lineage.html#khan-2016');
  await expect(page.locator('#khan-2016')).toBeVisible();
  await page.goto('lineage.html#justamant');
  await expect(page.locator('#justamant')).toBeVisible();
});

test('the first night, Wili formations and costume plates have keyboard controls', async ({page}) => {
  await page.goto('premiere.html#machinery');
  const lift = page.locator('#pr-lift');
  const previous = await page.locator('.pr-trap').getAttribute('transform');
  await lift.press('Home');
  await expect(lift).toHaveValue('0');
  await expect(page.locator('.pr-trap')).not.toHaveAttribute('transform', previous);
  await expect(page.locator('#lithograph img')).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('wilis.html');
  await page.locator('.wl-form').first().scrollIntoViewIfNeeded();   // the plans load as they come near
  await expect(page.locator('.wl-form .wl-plan').first()).toBeVisible();   // reduced motion: plans and words, no flight
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('wilis.html');
  await expect(page.locator('.wl.wl-on')).toBeAttached();
  await expect(page.locator('.wl-form')).toHaveCount(8);
  await page.locator('.wl-form a').first().focus();   // the Tab key flies to the first plan, and its controls wake
  await expect(page.locator('.wl-form').first()).toHaveAttribute('data-seen', '1');
  await expect(page.locator('.wl-desk')).not.toHaveAttribute('inert', '');
  const position = page.locator('.wl-range');
  const initial = await position.getAttribute('aria-valuetext');
  await position.press('End');
  await expect(position).not.toHaveAttribute('aria-valuetext', initial);
  await page.locator('.wl-plans button').first().press('Enter');
  await expect(page.locator('.wl-plans button').first()).toHaveAttribute('aria-current','step');
  await page.locator('[data-light=gas]').press('Enter');
  await expect(page.locator('[data-light=gas]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#costume')).toBeAttached();
});

test('scholarly filters preserve deep links', async ({page}) => {
  await shell(page,'premiere.html');
  const f = frame(page);
  await open(page);
  await dialog(page).locator('[data-panel=places]').click();
  await dialog(page).locator('a[href="perspectives.html"]').click();
  await f.locator('#glossary-query').fill('Hans');
  await expect(f.locator('#term-albert')).not.toBeVisible();
  await open(page);
  await dialog(page).getByRole('searchbox').fill('Albert');
  await dialog(page).locator('.mg-result[href="perspectives.html#term-albert"]').click();
  await expect(f.locator('#term-albert')).toBeInViewport();
  await expect(f.locator('#glossary-query')).toHaveValue('');
});

test('script-free portable edition has its illustrations, citations and internal destinations', async ({ browser },info) => {
  test.skip(info.project.name !== 'desktop', 'The reader uses the same responsive HTML everywhere.');
  const context = await browser.newContext({javaScriptEnabled:false,viewport:{width:240,height:680}});
  const page = await context.newPage();
  const extra = [];
  page.on('request', r => { if (!r.isNavigationRequest() && /^https?:/.test(r.url())) extra.push(r.url()); });
  await page.goto('downloads/giselle.html');
  expect(extra).toEqual([]);
  expect(await page.evaluate(() => Array.from(document.links).filter(a => a.hash && a.getAttribute('href').startsWith('#') && !document.getElementById(a.hash.slice(1))).map(a=>a.hash))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(240);
  await expect(page.locator('a[download]').first()).toBeAttached();
  await page.locator('#colophon summary').click();
  await expect(page.locator('#colophon pre')).toContainText('SIL OPEN FONT LICENSE');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(240);
  await context.close();
});

test('only sustained frame loss reduces detail and a manual selection wins', async ({page}) => {
  await page.goto('index.html');
  const levels = await page.evaluate(async () => {
    const sys = window.WV_SYS;
    await sys.detect();   // the probe started on load must finish: frames are not sampled before that
    sessionStorage.setItem('wv_tier','full');
    await sys.detect();
    const tiers = [];
    let now = 100;
    for (let i = 0; i < 44; i++) sys.sampleFrame(now += 50);
    tiers.push(sys.getTier());
    for (let i = 0; i < 44; i++) sys.sampleFrame(now += 50);
    tiers.push(sys.getTier());
    sys.setTier('full');
    for (let i = 0; i < 90; i++) sys.sampleFrame(now += 50);
    tiers.push(sys.getTier());
    return tiers;
  });
  expect(levels).toEqual(['full','light','full']);
});

for (const [width,height] of [[240,680],[1024,348],[1920,1080]]) {
  test('visual proof of the guide at ' + width + '×' + height, async ({page},info) => {
    test.skip(info.project.name !== 'desktop' || process.platform !== 'linux', 'One Linux baseline per viewport.');
    await page.setViewportSize({width,height});
    await shell(page);
    await page.locator('.gx-top .guide-open').click();
    await dialog(page).locator('[data-route="2"]').click();
    await page.evaluate(() => document.fonts.ready);
    await expect(dialog(page)).toHaveScreenshot('visit-' + width + '.png', { animations:'disabled', maxDiffPixelRatio:.014 });
  });
}

test('the diary stores nothing and saves a PDF', async ({ page }) => {
  await page.addInitScript(() => { navigator.canShare = () => false; });
  await page.goto('on-watching-diary.html');
  const box = page.locator('[id="before.feel"]');
  await box.fill('Quiet');
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('.pdf').click()]);
  expect(file.suggestedFilename()).toMatch(/\.pdf$/);
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain('Quiet');
  await page.reload();
  await expect(box).toHaveValue('');
});
