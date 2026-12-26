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

test('a visit protects first-time readers and safely opens the rest of the guide', async ({ page }) => {
  await shell(page);
  await page.locator('.gx-top .guide-open').click();
  const guide = dialog(page);
  await guide.locator('[data-route="0"]').click();
  await expect(guide.locator('[data-safe]')).toHaveAttribute('aria-pressed','true');
  await guide.locator('input').fill('murder');
  await expect(guide.locator('.mg-note')).toContainText('No matches');
  await guide.locator('[data-panel=visits]').click();
  await guide.locator('[href="evening.html#before"]').click();
  await frame(page).locator('#before a[href="#programme"]').click();
  await expect(page).toHaveURL(/programme/);
  const link = frame(page).locator('#before a[href="sources.html#src-pnb-giselle"]');
  await link.click();
  await guide.locator('[data-stay]').click();
  await expect(page).toHaveURL(/evening.html/);
  await link.click();
  await guide.locator('[data-continue]').click();
  await expect(page).toHaveURL(/sources.html/);
  await expect(frame(page).locator('#src-pnb-giselle')).toBeInViewport();
  await open(page);
  await guide.locator('[data-route="1"]').click();
  await guide.locator('a[href="versions.html#khan"]').click();
  await expect(frame(page).locator('#khan')).toBeInViewport();
  await open(page);
  await expect(guide.locator('a[href="versions.html#khan"] i')).toHaveText('✓');
  await expect(guide.locator('[data-route="1"]')).toHaveAttribute('aria-pressed','true');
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

test('horizontal exhibits keep keyboard focus and the previous arrow returns to the start', async ({page}) => {
  for (const [file, id] of [['gestures', 'ge-track'], ['premiere', 'pr-run']]) {
    await page.goto(file + '.html#' + id);
    const track = page.locator('#' + id);
    const previous = page.locator('button[aria-controls="' + id + '"]').first();
    await expect(previous).toBeDisabled();
    await track.press('ArrowRight');
    await expect(previous).toBeEnabled();
    await previous.click();
    await expect(previous).toBeDisabled();
    await expect(previous).toBeFocused();
    expect(await track.evaluate(el => el.scrollLeft)).toBeLessThanOrEqual(1);
  }
});

test('the manuscript overlay, gesture disclosures and branch addresses are reversible', async ({page}) => {
  await page.goto('table.html#light-table');
  const overlay = page.locator('[data-mt-toggle]');
  await overlay.click();
  await expect(page.locator('#mt-registration')).toBeVisible();
  await overlay.click();
  await expect(page.locator('#mt-registration')).not.toBeVisible();
  await page.goto('gestures.html');
  await page.locator('[data-depth="2"]').click();
  await expect(page.locator('.ge-study details[open]')).toHaveCount(14);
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
  await page.locator('#pr-depth').press('Home');
  await expect(page.locator('#pr-depth')).toHaveValue('0');
  await page.goto('wilis.html');
  await expect(page.locator('.wl-form')).toHaveCount(7);
  const position = page.locator('.wl-range');
  const initial = await position.getAttribute('aria-valuetext');
  await position.press('End');
  await expect(position).not.toHaveAttribute('aria-valuetext', initial);
  await page.locator('[data-view=gallery]').press('Enter');
  await expect(page.locator('[data-view=gallery]')).toHaveAttribute('aria-pressed','true');
  await page.locator('[data-light=gas]').press('Enter');
  await expect(page.locator('[data-light=gas]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#costume')).toBeAttached();
});

test('the evening cards print from one file and every card is described', async ({page}) => {
  await shell(page,'evening.html#programme');
  const cards = frame(page).locator('.ev-set img');
  await expect(cards).toHaveCount(12);
  for (const card of await cards.all()) {
    await card.scrollIntoViewIfNeeded();
    await expect.poll(() => card.evaluate(i => i.complete && i.naturalWidth)).toBe(594);
    expect((await card.getAttribute('alt')).length).toBeGreaterThan(30);
  }
  const file = await page.request.get('assets/cards/evening-cards.pdf');
  expect(file.ok()).toBe(true);
  expect((await file.body()).subarray(0, 5).toString()).toBe('%PDF-');
  await expect(frame(page).locator('.ev-cards a[href="assets/cards/evening-cards.pdf"]')).toBeVisible();
});

test('scholarly filters preserve deep links', async ({page}) => {
  await shell(page,'evening.html#programme');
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
    await dialog(page).locator('[data-route="3"]').click();
    await page.evaluate(() => document.fonts.ready);
    await expect(dialog(page)).toHaveScreenshot('visit-' + width + '.png', { animations:'disabled', maxDiffPixelRatio:.014 });
  });
}
