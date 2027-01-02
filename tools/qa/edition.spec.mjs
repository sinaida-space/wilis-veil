import { readFileSync } from 'node:fs';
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

test('the diary saves and reopens on Write with every field intact, refuses bad files and stores nothing', async ({ page }) => {
  await page.addInitScript(() => { navigator.canShare = () => false; });
  await page.goto('on-watching-diary.html');
  const write = page.locator('#write');
  const beforeUnload = () => page.evaluate(() => {
    const ev = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(ev);
    return ev.defaultPrevented;
  });
  expect(await beforeUnload()).toBe(false);

  await write.getByLabel('Title', { exact: true }).fill('Giselle at Garnier');
  await write.getByLabel('Date', { exact: true }).fill('2026-11-15');
  await write.getByLabel('Place', { exact: true }).fill('Palais Garnier');
  const notes = {
    'before.feel': 'Restless and curious',
    'before.drew': 'The moonlit second act',
    'before.mind': 'Silver mist over reeds',
    'interval.mood': 'Bright then brittle',
    'interval.place': 'High balcony sightline',
    'interval.close': 'Every breath carried up',
    'after.feel': 'Still and wide awake',
    'after.ten': 'The diagonal of arabesques',
    'after.mind': 'Cold air outside the doors',
    'later.feel': 'Unsettled by forgiveness',
    'later.hint': 'A shadow on wet stone',
    'later.mind': 'The same silence returning',
    'further.about': 'Refusal and mercy',
    'further.answers': 'Strings answering each lift',
    'further.here': 'The quiet of the hall',
    'further.admire': 'The stillness in Act II',
    'further.artists': 'The turn of the head stayed',
    'further.seek': 'A moment that holds its breath',
  };
  for (const [id, text] of Object.entries(notes)) await page.locator(`[id="${id}"]`).fill(text);
  expect(await beforeUnload()).toBe(true);

  const [pdfFile] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('.pdf').click(),
  ]);
  expect(pdfFile.suggestedFilename()).toMatch(/\.pdf$/);
  expect(await beforeUnload()).toBe(true);

  const [saved] = await Promise.all([
    page.waitForEvent('download'),
    write.getByRole('button', { name: 'Save to continue later' }).click(),
  ]);
  expect(saved.suggestedFilename()).toMatch(/\.json$/);
  const savedPath = await saved.path();
  const savedData = JSON.parse(readFileSync(savedPath, 'utf8'));
  await expect.poll(beforeUnload).toBe(false);

  await page.reload();
  await expect(write.getByLabel('Title', { exact: true })).toHaveValue('');
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
  await write.locator('.load input[type="file"]').setInputFiles(savedPath);
  // The opened evening is on screen, not the buttons below it.
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(write).toBeVisible();
  await expect(page.locator('#change')).toBeHidden();
  await expect(write.getByLabel('Title', { exact: true })).toHaveValue('Giselle at Garnier');
  await expect(write.getByLabel('Date', { exact: true })).toHaveValue('2026-11-15');
  await expect(write.getByLabel('Place', { exact: true })).toHaveValue('Palais Garnier');
  for (const [id, text] of Object.entries(notes)) await expect(page.locator(`[id="${id}"]`)).toHaveValue(text);

  // Opening a newer copy with the same id while the open evening has other words keeps both untouched.
  await write.getByLabel('Title', { exact: true }).fill('Live evening');
  await page.locator('[id="before.feel"]').fill('Live unsaved edit');
  expect(await beforeUnload()).toBe(true);
  await write.locator('.load input[type="file"]').setInputFiles({
    name: 'second.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      evenings: [{
        id: savedData.evenings[0].id,
        title: '<b>Second</b> evening',
        date: '2026-12-01',
        place: 'Sadler’s Wells',
        notes: { 'before.feel': { text: '<img src=x>Calm', at: '2099-01-01T00:00:00.000Z' } },
      }],
    })),
  });
  await expect(write).toBeVisible();
  await expect(write.getByLabel('Title', { exact: true })).toHaveValue('<b>Second</b> evening');
  await expect(page.locator('[id="before.feel"]')).toHaveValue('<img src=x>Calm');
  await expect(write.locator('img')).toHaveCount(0);
  await page.locator('button[data-go="change"]').click();
  await expect(page.locator('#change select option')).toHaveCount(2);
  await expect(page.locator('#change select')).toContainText('Live evening');
  const otherId = await page.locator('#change select option').nth(1).getAttribute('value');
  await page.locator('#change select').selectOption(otherId);
  await expect(page.locator('#change .rows')).toContainText('Live unsaved edit');
  await expect(page.locator('#change .rows')).toContainText('<img src=x>Calm');
  await page.locator('button[data-go="write"]').click();

  // Bad files (not JSON, no valid evening, over 2 MB) are refused without changing the diary.
  const alerts = [];
  page.on('dialog', async (d) => { alerts.push(d.message()); await d.accept(); });
  for (const bad of [
    { name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from('{not valid json') },
    { name: 'empty.json', mimeType: 'application/json', buffer: Buffer.from('{"evenings":[{"invalid":true}]}') },
    { name: 'oversized.json', mimeType: 'application/json', buffer: Buffer.alloc(2 * 1024 * 1024 + 16, ' ') },
  ]) {
    await write.locator('.load input[type="file"]').setInputFiles(bad);
  }
  expect(alerts).toEqual([
    'This file could not be read.',
    'This file could not be read.',
    'This file could not be read.',
  ]);
  await expect(write.getByLabel('Title', { exact: true })).toHaveValue('<b>Second</b> evening');
  await expect(page.locator('[id="before.feel"]')).toHaveValue('<img src=x>Calm');

  const stored = await page.evaluate(() => ({
    local: Object.keys(localStorage),
    session: Object.keys(sessionStorage),
    dump: JSON.stringify({ ...localStorage, ...sessionStorage }),
    cookies: document.cookie,
  }));
  expect(stored.local).toEqual(['wv-sound']);
  expect(stored.session.sort()).toEqual(['wv-entered', 'wv-veil']);
  expect(stored.dump).not.toContain('Giselle at Garnier');
  expect(stored.dump).not.toContain('Live evening');
  expect(stored.dump).not.toContain('Second');
  expect(stored.cookies).toBe('');
});

test('search for Myrtha drops text.html duplicates when their page is in the results', async ({ page }) => {
  await shell(page);
  await page.keyboard.press('/');
  const guide = dialog(page);
  await guide.getByRole('searchbox').fill('Myrtha');
  await expect(guide.locator('.mg-result').first()).toBeVisible();
  await expect(guide.locator('.mg-result[href="versions.html#khan-rehearsal"]')).toBeVisible();
  await expect(guide.locator('.mg-result[href="text.html#khan-rehearsal"]')).toHaveCount(0);

  const check = await page.evaluate(async () => {
    const { library, find } = await import('./js/nav-search.js');
    const rows = await library();
    const hits = find(rows, 'Myrtha');
    const seen = new Set(hits.map((r) => r.href));
    return {
      total: hits.length,
      keptInIndex: rows.some((r) => r.href === 'text.html#khan-rehearsal' && r.same === 'versions.html#khan-rehearsal'),
      duplicates: hits.filter((r) => r.same && seen.has(r.same)).map((r) => r.href),
      hasPrimary: seen.has('versions.html#khan-rehearsal') && seen.has('versions.html#rare-noh') && seen.has('versions.html#v-alonso'),
      droppedCopies: ['text.html#khan-rehearsal', 'text.html#rare-noh', 'text.html#v-alonso'].every((h) => !seen.has(h)),
      unmarkedUnique: ['text.html#v-ek', 'text.html#v-khan', 'text.html#v-dth', 'text.html#v-fokine'].every((h) => !rows.find((r) => r.href === h)?.same),
      cullbergHasEk: find(rows, 'Cullberg').some((r) => r.href === 'text.html#v-ek'),
    };
  });
  expect(check.keptInIndex).toBe(true);
  expect(check.duplicates).toEqual([]);
  expect(check.hasPrimary).toBe(true);
  expect(check.droppedCopies).toBe(true);
  expect(check.unmarkedUnique).toBe(true);
  expect(check.cullbergHasEk).toBe(true);
  expect(check.total).toBeLessThan(92);

  await guide.getByRole('searchbox').fill('Cullberg');
  await expect(guide.locator('.mg-result[href="text.html#v-ek"]')).toBeVisible();
});
