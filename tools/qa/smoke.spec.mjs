// What a visitor does most, checked in a real browser: every page opens cleanly, the version cards open and close,
// the scenes step and keep their place on reload, the entrance choice is kept, and the answers survive a reload.
import { test, expect } from '@playwright/test';
import { sitePages } from '../site.mjs';
import { overlaps } from './overlap.mjs';

const PAGES = sitePages();

// The entry screen (js/gate.js) asks once per visit; these checks run as a visit that has already chosen.
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { try { sessionStorage.setItem('wv-entered', '1'); } catch (e) { /* storage unavailable */ } }); });

// Collects what a visitor would never see but that means something broke: script errors, console errors and
// requests to this site that fail.
function watch(page) {
  const problems = [];
  page.on('pageerror', (e) => problems.push(`script error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  page.on('response', (r) => { if (r.url().startsWith('http://127.0.0.1:8790/') && r.status() >= 400 && !r.url().endsWith('/404-check')) problems.push(`${r.status()} ${r.url()}`); });
  return problems;
}

for (const file of PAGES) {
  test(`${file} opens without errors`, async ({ page }) => {
    const problems = watch(page);
    await page.goto(file, { waitUntil: 'load' });
    await page.waitForTimeout(1500);   // the scripts finish their first build
    await expect(page.locator('h1').first()).toBeAttached();
    if (['through-the-veil.html', 'theatre.html'].includes(file)) {
      const scripts = await page.evaluate(() => performance.getEntriesByType('resource').map(r => new URL(r.name).pathname));
      expect(scripts).toContain(file === 'theatre.html' ? '/js/stage.js' : '/js/productions.js');
      expect(scripts.filter(src => /^\/js\/(acts|versions|light|beams)\.js$/.test(src))).toEqual([]);
    }
    if (!['walk.html', 'theatre.html'].includes(file)) {
      expect(await page.evaluate(() => scrollY), `${file} opens at top`).toBe(0);
    }
    expect(problems).toEqual([]);
  });
}

test('only the walk sets up the backstage timeline', async ({ page }) => {
  await page.goto('walk.html#backstage');
  await expect(page.locator('.ltp')).toBeAttached();
  await expect(page.locator('.ltp-track button').first()).toBeAttached();
});

test('the hall opens the illustrated rooms and the complete Auditorium atlas', async ({ page }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('walk.html#rue');
  await expect(page.locator('#pel-rue .pel-sp')).toContainText('temporary house');
  await page.locator('#pel-rue .pel-back').click();
  await page.locator('.pel-rooms [data-room=pit]').click();
  await expect(page.locator('#pel-pit .pel-sp')).toContainText('Adolphe Adam');
  await page.locator('#pel-pit .pel-back').click();
  await page.locator('.pel-rooms [data-room=auditorium]').click();
  await expect(page).toHaveURL(/auditorium\.html$/);
  await expect(page.locator('#aud-hall')).toContainText('A hall built for looking');
  const count = await page.evaluate(async () => (await import('./js/atlas.js')).THEATRES.length);
  await expect(page.locator('#aud-steps [id^="atl-"]')).toHaveCount(count);
  expect(problems).toEqual([]);
});

test('a version card opens, steps and closes', async ({ page }) => {
  const problems = watch(page);
  await page.goto('versions.html');
  const cards = page.locator('#tl-row .tl-col');
  await expect(cards.first()).toBeAttached();
  const opener = page.locator('#tl-row h3 button').nth(1);
  await opener.evaluate((b) => b.click());
  const sheet = page.locator('.vs');
  await expect(sheet).toBeVisible();
  const title = await page.locator('#vs-h').textContent();
  await page.locator('.vs-next').click();
  await expect(page.locator('#vs-h')).not.toHaveText(title);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  expect(problems).toEqual([]);
});

test('a comparison pair restores directly, ignores malformed hashes, copies its address and returns from a sheet', async ({ page }) => {
  const problems = watch(page);
  await page.goto('versions.html#pair/coralli/inger');
  await page.waitForTimeout(400);
  await expect(page.locator('#cr-pair-a')).toHaveValue('coralli');
  await expect(page.locator('#cr-pair-b')).toHaveValue('inger');
  await expect(page.locator('#cr-pair')).toBeInViewport();
  await expect.poll(() => page.evaluate(() => {
    const header = document.querySelector('.wv-top')?.getBoundingClientRect();
    const sel = document.querySelector('#cr-pair-a')?.getBoundingClientRect();
    return Boolean(header && sel && sel.top >= Math.max(0, header.bottom) && sel.top < window.innerHeight / 2);
  })).toBe(true);
  await expect(page.locator('#cr-pair [data-status="b"]')).toHaveText(/Announced: premiere on 25 June 2027/);
  await expect(page.locator('#cr-pair [data-status="a"]')).toBeHidden();
  await expect(page.locator('#cr-pair .cr-pair-empty').first()).toHaveText('Not announced yet.');

  // Opening a version sheet from the comparison and closing by button or Back returns to the same pair.
  await page.locator('#cr-pair [data-side="b"]').click();
  await expect(page.locator('#versions')).toBeVisible();
  await expect(page).toHaveURL(/versions\.html#v-inger$/);
  await page.locator('#versions .vs-close').click();
  await expect(page.locator('#versions')).toBeHidden();
  await expect(page).toHaveURL(/versions\.html#pair\/coralli\/inger$/);
  await page.locator('#cr-pair [data-side="b"]').click();
  await expect(page.locator('#versions')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#versions')).toBeHidden();
  await expect(page).toHaveURL(/versions\.html#pair\/coralli\/inger$/);

  // Copy button copies direct address and resets when the pair changes; refused clipboard shows read-only input.
  await page.evaluate(() => {
    window._copied = '';
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text) => { window._copied = text; } },
      configurable: true,
    });
  });
  const copyBtn = page.locator('#cr-pair [data-copy]');
  await copyBtn.click();
  await expect(copyBtn).toHaveText('Link copied');
  await expect(page.locator('#cr-pair [role="status"]')).toHaveText('Link copied');
  expect(await page.evaluate(() => window._copied)).toMatch(/\/versions\.html#pair\/coralli\/inger$/);
  expect(await page.evaluate(() => window._copied)).not.toContain('index.html?p=');

  await page.locator('#cr-pair-a').selectOption('ek');
  await expect(page).toHaveURL(/versions\.html#pair\/ek\/inger$/);
  await expect(copyBtn).toHaveText('Copy link to this comparison');

  // A delayed clipboard answer that settles after the pair changes does nothing.
  await page.evaluate(() => {
    window._pending = [];
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => new Promise((res, rej) => window._pending.push({ res, rej })) },
      configurable: true,
    });
  });
  await copyBtn.click();
  await page.locator('#cr-pair-b').selectOption('khan');
  await expect(page).toHaveURL(/versions\.html#pair\/ek\/khan$/);
  await page.evaluate(() => { window._pending[0].res(); });
  await page.waitForTimeout(50);
  await expect(copyBtn).toHaveText('Copy link to this comparison');
  await expect(page.locator('#cr-pair [role="status"]')).toHaveText('');
  await expect(page.locator('#cr-pair input[readonly]')).toHaveCount(0);

  await copyBtn.click();
  await page.locator('#cr-pair-b').selectOption('inger');
  await expect(page).toHaveURL(/versions\.html#pair\/ek\/inger$/);
  await page.evaluate(() => { window._pending[1].rej(new Error('denied')); });
  await page.waitForTimeout(50);
  await expect(copyBtn).toBeVisible();
  await expect(copyBtn).toHaveText('Copy link to this comparison');
  await expect(page.locator('#cr-pair input[readonly]')).toHaveCount(0);

  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('denied')) },
      configurable: true,
    });
  });
  await copyBtn.click();
  const fallback = page.locator('#cr-pair input[readonly]');
  await expect(fallback).toBeVisible();
  await expect(fallback).toHaveValue(/\/versions\.html#pair\/ek\/inger$/);

  // Opening without a hash keeps the address until a select changes; malformed hashes are ignored.
  await page.goto('versions.html');
  await expect(page).toHaveURL(/versions\.html$/);
  await page.locator('#cr-pair-b').selectOption('masilo');
  await expect(page).toHaveURL(/versions\.html#pair\/coralli\/masilo$/);

  for (const bad of ['#pair/coralli/unknown', '#pair/coralli', '#pair/%3Cimg%20src=x%3E/inger']) {
    await page.goto('about:blank');   // a fresh visit, not a jump inside the open page
    await page.goto('versions.html' + bad);
    await expect(page.locator('#cr-pair-a')).toHaveValue('coralli');
    await expect(page.locator('#cr-pair-b')).toHaveValue('khan');
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expect(page.locator('#cr-pair img')).toHaveCount(0);
  }
  expect(problems).toEqual([]);
});

test('theatre steps through scenes and keeps the scene on reload', async ({ page }) => {
  test.setTimeout(process.env.CI ? 180_000 : 60_000);
  const problems = watch(page);
  await page.goto('theatre.html#scene-1');
  await expect(page.locator('html')).toHaveClass(/\bready\b/);
  await page.locator('#next').click();
  await expect(page).toHaveURL(/#scene-2$/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/\bready\b/);
  await expect(page).toHaveURL(/#scene-2$/);
  await page.locator('#prev').click();
  await expect(page).toHaveURL(/#scene-1$/);
  expect(problems).toEqual([]);
});

test('every scene shows the way on from its first frame to its end', async ({ page }) => {
  test.setTimeout(process.env.CI ? 240_000 : 90_000);
  const problems = watch(page);
  await page.goto('theatre.html#scene-7');
  await expect(page.locator('html')).toHaveClass(/\bready\b/);
  for (const [next, hash] of [['Act II. The grave', 8], ['Myrtha and the Wilis', 9], ['Albrecht’s entrance', 10], ['Dawn and the ending', 11]]) {
    await expect(page.locator('#next')).toBeInViewport();
    await expect(page.locator('#next')).toHaveText('Next: ' + next);
    await page.locator('#next').click();
    await expect(page).toHaveURL(new RegExp('#scene-' + hash + '$'));
    await expect(page.locator('#place')).toContainText(`scene ${hash} of 11`);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  }
  await page.locator('.wv-next').scrollIntoViewIfNeeded();
  await expect(page.locator('.wv-on')).toContainText('One gesture, two centuries');
  await expect(page.locator('#th-nav')).toBeHidden();
  await page.locator('.wv-prev').click();
  await expect(page).toHaveURL(/#scene-10$/);
  await page.goBack();
  await expect(page.locator('#place')).toContainText('scene 11 of 11');
  expect(problems).toEqual([]);
});

test('the walk keeps its graphics choice on reload', async ({ page }) => {
  const problems = watch(page);
  await page.goto('walk.html#hall');
  await page.locator('#menu-open').click();
  const light = page.locator('#mn-gfx');
  await light.click();
  const choice = await light.getAttribute('aria-pressed') === 'true' ? 'light' : 'full';
  expect(await page.evaluate(() => localStorage.getItem('wv-graphics'))).toBe(choice);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-tier', choice);
  await expect(light).toHaveAttribute('aria-pressed', String(choice === 'light'));
  expect(problems).toEqual([]);
});

test('Programme stations load the walk on demand and return to the hall', async ({ page }) => {
  const problems = watch(page);
  const scripts = new Set();
  page.on('request', r => scripts.add(new URL(r.url()).pathname));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    localStorage.setItem('wv-guide', '1');
    const gl = WebGL2RenderingContext.prototype, draw = gl.drawElements;
    window.meshDraws = 0;
    gl.drawElements = function (...args) {
      if (this.canvas.id === 'scene') window.meshDraws++;
      return draw.apply(this, args);
    };
  });
  await page.goto('walk.html#hall');
  expect(scripts.has('/js/scene-engine.js')).toBe(false);
  await page.locator('#menu-open').click();
  await page.locator('[data-go=programme]').click();
  await page.locator('.pg-b [data-go=station][data-i="7"]').click();
  await expect(page.locator('.sc-pos')).toContainText('Act II');
  expect(scripts.has('/js/scene-engine.js')).toBe(true);
  expect(scripts.has('/js/theatre.js')).toBe(false);
  expect(scripts.has('/js/deadance.js')).toBe(false);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('wv-programme')).s)).toContain(7);
  // Wait for a real depth mesh, then check it goes idle and wakes on input.
  await page.waitForFunction(() => window.meshDraws > 0);
  await expect.poll(() => page.evaluate(async () => {
    const n = window.meshDraws;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return window.meshDraws - n;
  })).toBe(0);
  const idle = await page.evaluate(() => window.meshDraws);
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(n => window.meshDraws > n, idle);
  await page.keyboard.up('ArrowLeft');
  await page.locator('#menu-open').click();
  await page.locator('[data-go=programme]').click();
  await page.locator('.pg-hall').click();
  await expect(page.locator('#peletier')).toBeVisible();
  expect(problems).toEqual([]);
});

test('the answers survive a reload', async ({ page }) => {
  await page.goto('walk.html#hall');
  await page.evaluate(() => localStorage.setItem('wv-dialogue', JSON.stringify({ first: 'ghost', last: 'forgive', q: {}, dir: {}, lifar: {} })));
  await page.reload();
  await page.waitForTimeout(1200);   // the page loads and may save its own state
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('wv-dialogue')));
  expect(kept.first).toBe('ghost');
  expect(kept.last).toBe('forgive');
});

test('the veil on the index gathers by itself and never holds the scroll', async ({ page }) => {
  await page.goto('index.html');
  await expect(page.locator('#ov')).toHaveClass(/veiled/);
  await expect(page.locator('#ov')).toHaveClass(/gathered/, { timeout: 4000 });
  await expect.poll(() => page.locator('.gx-veil').count(), { timeout: 4000 }).toBe(0);
  expect(await page.evaluate(() => sessionStorage.getItem('wv-veil'))).toBe('1');
  await page.reload();
  await expect(page.locator('#ov')).toHaveClass(/gathered/, { timeout: 2000 });   // once a session: a short dissolve
});

test('a room name grows under the hand and stays clear of its neighbours', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'hover is a mouse thing');
  await page.addInitScript(() => sessionStorage.setItem('wv-veil', '1'));
  for (const [w, h] of [[1440, 900], [1000, 508]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('index.html');
    await expect(page.locator('#ov')).toHaveClass(/gathered/);
    const names = page.locator('.pl-names .pl-name');
    for (let i = 0; i < await names.count(); i++) {
      await names.nth(i).hover();
      await page.waitForTimeout(350);
      const clash = await page.evaluate((i) => {
        const all = [...document.querySelectorAll('.pl-names .pl-name')], a = all[i].getBoundingClientRect();
        if (a.width < 1) return 'no size';
        const t = getComputedStyle(all[i]).transform; if (t === 'none') return 'did not grow';
        for (const b of all) { if (b === all[i]) continue; const r = b.getBoundingClientRect(); if (r.width && a.left < r.right && r.left < a.right && a.top < r.bottom && r.top < a.bottom) return b.textContent; }
        return '';
      }, i);
      expect(clash, `${w}x${h} name ${i}`).toBe('');
    }
  }
});

test('the text version reads without scripts', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('text.html');
  await expect(page.locator('#toc')).toBeVisible();
  expect(await page.locator('#text section').count()).toBeGreaterThan(5);
  await page.goto('versions.html#khan-hilarion');
  await expect(page.locator('#khan-hilarion')).toBeInViewport();
  await expect(page.locator('.study-jumps').first()).toBeVisible();
  await expect(page.locator('.print-toggle')).toBeHidden();
  await context.close();
});

test('theatre scenes 1 and 8 load Act I and Act II cleanly', async ({ page }) => {
  const problems = watch(page);
  const maps = [];
  page.on('request', r => {
    if (r.url().endsWith('-depth-hq.webp')) maps.push(r.url().split('/').pop());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('theatre.html#scene-1');
  await expect(page.locator('html')).toHaveClass(/\bready\b/);
  await expect(page.locator('.tc-act')).toHaveText('Act I');
  await expect(page.locator('#marks button').first()).toBeAttached();
  await expect(page.locator('.tc-title')).not.toBeEmpty();
  expect(maps).toEqual(['act-village-1845-depth-hq.webp']);

  await page.goto('theatre.html#scene-8');
  await expect(page.locator('html')).toHaveClass(/\bready\b/);
  await expect(page.locator('.tc-act')).toHaveText('Act II');
  await expect(page.locator('#marks button').first()).toBeAttached();
  await page.locator('.skip[href="#details"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#details')).toBeFocused();
  await expect(page).toHaveURL(/#scene-8$/);
  expect(maps).toEqual(['act-village-1845-depth-hq.webp', 'act-cross-1845-depth-hq.webp']);
  const scripts = await page.evaluate(() => performance.getEntriesByType('resource').map(r => new URL(r.name).pathname));
  expect(scripts).toContain('/js/scene-engine.js');
  expect(scripts).not.toContain('/js/deadance.js');
  await page.locator('#act').click();
  await expect(page.locator('.dd-stage')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.dd-stage')).toHaveCount(0);
  expect(await page.locator('#c').evaluate(c => c.getContext('webgl2').getError())).toBe(0);
  expect(problems).toEqual([]);
});

test('without WebGL2 the scene, citations and navigation still work', async ({ page }) => {
  const problems = watch(page);
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : getContext.call(this, type, ...args);
    };
  });
  await page.goto('walk.html#hall');
  await page.locator('#menu-open').click();
  await page.locator('[data-go=programme]').click();
  await page.locator('.pg-b [data-go=station][data-i="7"]').click();
  await expect(page).toHaveURL(/theatre\.html#scene-8$/);
  await expect(page.locator('body')).toHaveCSS('opacity', '1');
  await expect(page.locator('#still')).toBeVisible();
  await page.locator('#still').evaluate((image) => image.decode());
  if (await page.locator('#open').isVisible()) await page.locator('#open').click();
  await expect(page.locator('#note p').first()).toBeVisible();
  await expect(page.locator('#note a[data-ref]').first()).toContainText('Gautier');
  await page.locator('#next').click();
  await expect(page).toHaveURL(/#scene-9$/);
  await expect(page.locator('#still')).toHaveAttribute('src', /wilis-glade/);
  expect(problems).toEqual([]);
});

test('ballet-101 has 20 steps including notation and the house', async ({ page }) => {
  const problems = watch(page);
  await page.goto('ballet-101.html');
  await page.waitForTimeout(800);
  await expect(page.locator('.b101-toc ol li')).toHaveCount(20);
  await expect(page.locator('#b101-notation')).toBeAttached();
  await expect(page.locator('#b101-house')).toBeAttached();
  await page.locator('#b101-notation').scrollIntoViewIfNeeded();
  await page.locator('#b101-house').scrollIntoViewIfNeeded();
  expect(problems).toEqual([]);
});

test('Gramophone shows the selected ring and lets readers browse without playing', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('gramophone.html');
  await expect(page.locator('#needle')).toBeInViewport();
  const themes = page.locator('#tracks button');
  await expect(themes).toHaveCount(15);
  await themes.first().press('ArrowDown');
  await expect(themes.nth(1)).toBeFocused();
  await page.locator('#needle').press('ArrowRight');
  await expect(page.locator('#gr-prev')).toBeFocused();
  await expect(page.locator('#needle')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#gr-score svg')).toBeVisible();
  const disc = page.locator('#disc');
  const box = await disc.boundingBox();
  await disc.click({ position: { x: .445 * box.width, y: .508 * box.height } });
  await expect(page.locator('#gr-print')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#gr-print')).toBeHidden();
  await disc.click({ position: { x: .175 * box.width, y: .508 * box.height } });
  await expect(themes.nth(8)).toBeFocused();
  await expect(page.locator('#needle')).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => performance.getEntriesByType('resource').some(r => /\/sound(?:-lab)?\.js$/.test(r.name)))).toBe(false);
});

test('production studies put evidence before an optional index and keep the sources together', async ({page}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('versions.html#khan');
  const khan = page.locator('article[aria-labelledby=khan]');
  await expect(page.locator('.study-folio, .study-index a span, .study-jumps a span')).toHaveCount(0);
  await expect(khan.locator('.study-lead a[href*="susyq.es"]')).toBeVisible();
  await expect(khan.locator('.study-lead a[href*="giselle-synopsis"]')).toBeVisible();
  const index = khan.locator('.study-jumps');
  await expect(index.locator('nav')).toBeHidden();
  await index.locator('summary').press('Enter');
  await index.locator('a[href="#khan-time"]').click();
  await expect(page.locator('#khan-time')).toBeInViewport();
  await expect(index.locator('nav')).toBeHidden();
  await expect(khan.locator('.study-controls select option:checked')).toHaveText('How long does it take to fold a shirt?');
  await expect(khan.locator('.study-page a[href*="thedailystar.net"]')).toHaveCount(3);
  await expect(khan.locator('.study-page a[hreflang=bn]')).toHaveCount(1);
  await expect(khan.locator('.study-page a[href*="economicsobservatory.com"]')).toHaveText('Dina M. Siddiqi');
  await page.goto('text.html#khan-savar');
  await expect(page.locator('#khan-savar')).toBeInViewport();
  await expect(page.locator('section[aria-labelledby=khan] a[href*="dhakatribune.com"]')).toHaveCount(1);
  await page.goto('sources.html#reading-by-topic');
  await page.locator('#reading-language').selectOption('Bangla');
  await page.locator('#reading-query').fill('মজুরি');
  await expect(page.locator('#reading-prothom-2023')).toBeVisible();
});

test('a passage stays readable in a narrow pane and after resizing', async ({page}) => {
  await page.setViewportSize({ width: 296, height: 680 });
  await page.goto('versions.html#khan-price');
  const controls = page.locator('article[aria-labelledby=khan] .study-controls');
  await expect(controls.locator('.study-picker')).toBeVisible();
  const select = controls.locator('select');   // hidden beside the contents on a wide page
  await select.selectOption('#khan-savar');
  await expect(page.locator('#khan-savar')).toBeInViewport();
  await expect(controls).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(296);
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(controls.locator('.study-picker')).toBeHidden();
  await expect(select).toHaveValue('#khan-savar');
  await expect(page.locator('#khan-savar')).toBeInViewport();
  await page.locator('.study-toc a[href="#khan-dress"]').click();
  await expect(page.locator('#khan-dress')).toBeInViewport();
  await page.setViewportSize({ width: 296, height: 680 });
  await expect(controls.locator('.study-picker')).toBeVisible();
  await expect(select).toHaveValue('#khan-dress');
  await expect(page.locator('#khan-dress')).toBeInViewport();
});

test('a long study reads downwards and its contents follow', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('versions.html#khan-hilarion');
  const strip = page.locator('.study-track').first();
  const passage = page.locator('#khan-hilarion');
  await expect(passage).toBeInViewport();
  const at = () => passage.evaluate(el => { const r = el.getBoundingClientRect(); return [r.left, r.top]; });
  const [x, y] = await at();
  await page.evaluate(() => scrollBy(0, 100));
  await expect.poll(async () => (await at())[1]).toBeLessThan(y - 80);
  expect(Math.abs((await at())[0] - x)).toBeLessThanOrEqual(1);
  await strip.locator('.study-toc a[href="#khan-touch"]').click();
  await expect(page.locator('#khan-touch')).toBeInViewport();
  await expect(page).toHaveURL(/#khan-touch$/);
  await expect(strip.locator('.study-toc a[href="#khan-touch"]')).toHaveAttribute('aria-current', 'location');
});

test('through-the-veil, giselles and gramophone render and respond cleanly', async ({ page }) => {
  const problems = watch(page);
  await page.goto('through-the-veil.html');
  await page.waitForTimeout(600);
  await expect(page.locator('.tv-char')).toHaveCount(6);
  await page.locator('#tv-form input[type="radio"][value="1,1"]').first().check();
  await expect(page.locator('.tv-res li').first()).toBeAttached();

  await page.goto('giselles.html');
  await page.waitForTimeout(600);
  await expect(page.locator('.ev-step').first()).toBeAttached();

  await page.goto('gramophone.html');
  await page.waitForTimeout(600);
  await expect(page.locator('#tracks button').first()).toBeAttached();
  await page.locator('#needle').click();
  await expect(page.locator('#needle')).toHaveAttribute('aria-pressed', 'true');
  for (const cond of ['clean', 'worn', 'ruined']) {
    await page.locator(`[data-cond="${cond}"]`).click();
    await expect(page.locator(`[data-cond="${cond}"]`)).toHaveAttribute('aria-pressed', 'true');
  }
  await page.locator('#gr-needle').fill('75');
  await page.locator('#gr-clicks').fill('20');
  expect(problems).toEqual([]);
});

// Every page fits horizontally with zero errors and no text overlaps across phone, tablet, landscape and desktop viewports.
const VIEWPORTS = [[320, 568], [375, 667], [390, 844], [768, 1024], [844, 390], [1280, 600], [1440, 900]];
for (const [w, h] of VIEWPORTS) {
  test(`zero overflow and clean layout at ${w}×${h}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'viewports are set explicitly here');
    test.setTimeout(process.env.CI ? 540_000 : 180_000);
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript(() => sessionStorage.setItem('wv-veil', '1'));
    const problems = watch(page);
    const bad = [];
    for (const file of PAGES) {
      await page.goto(file, { waitUntil: 'load' });
      await page.waitForTimeout(500);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      if (overflow) bad.push(`${file}: horizontal overflow`);
      const ov = await page.evaluate(overlaps);
      bad.push(...ov.map((o) => `${file}: ${o}`));
    }
    expect(problems).toEqual([]);
    expect([...new Set(bad)]).toEqual([]);
  });
}

// Multi-scroll overlap sweep across representative sizes, at rest and with each home chapter open.
const SIZES = [[375, 667], [1280, 600], [1440, 900]];
for (const [w, h] of SIZES) {
  test(`no text overlaps across scroll at ${w}×${h}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'sizes are set here, once');
    test.setTimeout(process.env.CI ? 1_800_000 : 300_000);
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript(() => sessionStorage.setItem('wv-veil', '1'));   // the veil has its own test
    const found = [];
    for (const file of PAGES) {
      await page.goto(file);
      await page.waitForTimeout(500);
      const H = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < Math.min(H, 12000); y += Math.round(h * 0.8)) {
        await page.evaluate((v) => scrollTo(0, v), y);
        await page.waitForTimeout(file.startsWith('scorebook') ? 900 : 120);   // the sleeve takes 0.7 s to turn over
        found.push(...(await page.evaluate(overlaps)).map((o) => `${file} @${y}: ${o}`));
      }
    }
    await page.goto('index.html');
    await page.waitForTimeout(1200);
    for (const id of ['scenes', 'premiere', 'music', 'basics', 'versions', 'readings']) {
      if (w < 768) {   // on a phone the chapters are a list; wider, the plan's names are the menu
        await page.locator(`.gx-ch[data-ch="${id}"] .gx-t`).focus();
        for (const wait of [150, 1200]) {   // as it opens, and once it has settled
          await page.waitForTimeout(wait);
          found.push(...(await page.evaluate(overlaps)).map((o) => `index.html, ${id} open: ${o}`));
        }
      }
      // On a wide screen hovering a name pops its chapter's pages out to the right of the names; a short window scrolls down to them.
      if (w >= 768) {
        await page.locator(`.pl-name[data-ch="${id}"]`).first().hover({ force: true });   // hover pops its pages out (forced: the name leans towards the pointer)
        for (const wait of [150, 1200]) {
          await page.waitForTimeout(wait);
          found.push(...(await page.evaluate(overlaps)).map((o) => `index.html, ${id} on the plan: ${o}`));
        }
        await page.evaluate(() => document.querySelector('.gx')?.scrollTo(0, 1e5));
        await page.waitForTimeout(250);
        found.push(...(await page.evaluate(overlaps)).map((o) => `index.html, ${id} on the plan, scrolled: ${o}`));
        await page.evaluate(() => document.querySelector('.gx')?.scrollTo(0, 0));
        await page.mouse.move(0, h - 1);
      }
    }
    expect([...new Set(found)]).toEqual([]);
  });
}

// Je suis le spectre d'une rose que tu portais hier au bal.

