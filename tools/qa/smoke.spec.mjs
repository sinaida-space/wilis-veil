// What a visitor does most, checked in a real browser: every page opens cleanly, the version cards open and close,
// the scenes step and keep their place on reload, the entrance choice is kept, and the answers survive a reload.
import { test, expect } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { overlaps } from './overlap.mjs';

const PAGES = readdirSync(new URL('../../', import.meta.url)).filter((f) => f.endsWith('.html'));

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
    expect(problems).toEqual([]);
  });
}

test('every page opens at the top', async ({ page }) => {
  for (const file of PAGES.filter((f) => !['walk.html', 'theatre.html'].includes(f))) {
    await page.goto(file);
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => scrollY), file).toBe(0);
  }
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

test('the walk steps through scenes and keeps the scene on reload', async ({ page }) => {
  const problems = watch(page);
  await page.goto('theatre.html#scene-1');
  await page.waitForTimeout(1500);
  await page.locator('#next').click();
  await expect(page).toHaveURL(/#scene-2$/);
  await page.reload();
  await page.waitForTimeout(1500);
  await expect(page).toHaveURL(/#scene-2$/);
  await page.locator('#prev').click();
  await expect(page).toHaveURL(/#scene-1$/);
  expect(problems).toEqual([]);
});

test('the entrance choice is kept on this device', async ({ page }) => {
  const problems = watch(page);
  await page.goto('walk.html#hall');   // walk.html opens only for a room of the hall
  await expect(page.locator('#gate')).toBeAttached();   // a room link skips the entry page without painting it
  // Every choice on the gate is answered (graphics: Light), then the visitor enters.
  for (const name of await page.locator('#gate input[type=radio]').evaluateAll((els) => [...new Set(els.map((e) => e.name))])) {
    const pick = name === 'graphics' ? page.locator('#gfx-light') : page.locator(`#gate input[name="${name}"]`).first();
    await pick.evaluate((el) => el.click());
  }
  await page.locator('#go').evaluate((b) => b.click());   // the hall in points animates under it, so a pointer click never settles
  await expect(page.locator('#gate')).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('wv-graphics'))).toBe('light');
  await page.reload();
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => localStorage.getItem('wv-graphics'))).toBe('light');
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
  await context.close();
});

// No piece of text may sit on another, at any size, at rest or with a home chapter open. Each page is read screen by
// screen down its length; the sizes run from a short laptop window to a phone.
const SIZES = [[1000, 508], [1440, 900], [1920, 1080], [390, 844]];
for (const [w, h] of SIZES) {
  test(`no text overlaps at ${w}×${h}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'sizes are set here, once');
    test.setTimeout(300_000);
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript(() => sessionStorage.setItem('wv-veil', '1'));   // the veil has its own test
    const found = [];
    for (const file of PAGES) {
      await page.goto(file);
      await page.waitForTimeout(1500);
      const H = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < Math.min(H, 12000); y += Math.round(h * 0.8)) {
        await page.evaluate((v) => scrollTo(0, v), y);
        await page.waitForTimeout(300);
        found.push(...(await page.evaluate(overlaps)).map((o) => `${file} @${y}: ${o}`));
      }
    }
    await page.goto('index.html');
    await page.waitForTimeout(1500);
    for (const id of ['story', 'premiere', 'music', 'machinery', 'versions', 'basics', 'readings']) {
      if (w < 768) {   // on a phone the chapters are a list; wider, the plan's names are the menu
        await page.locator(`.gx-ch[data-ch="${id}"] .gx-t`).focus();
        for (const wait of [150, 1500]) {   // as it opens, and once it has settled
          await page.waitForTimeout(wait);
          found.push(...(await page.evaluate(overlaps)).map((o) => `index.html, ${id} open: ${o}`));
        }
      }
      // On a wide screen hovering a name pops its chapter's pages out to the right of the names; a short window scrolls down to them.
      if (w >= 768) {
        await page.locator(`.pl-name[data-ch="${id}"]`).hover({ force: true });   // hover pops its pages out (forced: the name leans towards the pointer)
        for (const wait of [150, 1500]) {
          await page.waitForTimeout(wait);
          found.push(...(await page.evaluate(overlaps)).map((o) => `index.html, ${id} on the plan: ${o}`));
        }
        await page.evaluate(() => document.querySelector('.gx')?.scrollTo(0, 1e5));
        await page.waitForTimeout(300);
        found.push(...(await page.evaluate(overlaps)).map((o) => `index.html, ${id} on the plan, scrolled: ${o}`));
        await page.evaluate(() => document.querySelector('.gx')?.scrollTo(0, 0));
        await page.mouse.move(0, h - 1);
      }
    }
    expect([...new Set(found)]).toEqual([]);
  });
}

