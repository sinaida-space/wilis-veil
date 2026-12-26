import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';

// Independently compare network requests with the ordinary download links.
const source = readFileSync(new URL('../../sources.html', import.meta.url), 'utf8');
const links = /<li id="depth-([a-z]+)">.*?<a href="([^"]+)">Original<\/a> · <a href="([^"]+)">Depth map<\/a>/g;
const plates = Object.fromEntries([...source.matchAll(links)].map(([,id,src,depth])=>[id,{src,depth,title:id}]));

test.use({ reducedMotion: 'reduce' });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('wv-entered','1');
    sessionStorage.setItem('wv-veil','1');
    localStorage.setItem('wv-sound','off');
  });
});

test('each cover loads its registered depth and keeps the original available', async ({ page }) => {
  const failed = [];
  page.on('pageerror', e => failed.push(e.message));
  for (const [file, name] of Object.entries({
    gestures:'vendanges', evening:'duet', premiere:'grave', perspectives:'willy', scorebook:'glade',
  })) {
    await page.goto(file + '.html');
    if (file === 'scorebook') await page.locator('[data-do=open]').click();
    const host = page.locator('[data-relief="' + name + '"]');
    await host.scrollIntoViewIfNeeded();
    await expect(host.locator('canvas')).toBeVisible();
    const response = await page.evaluate(url => performance.getEntriesByName(new URL(url,location.href).href).length, plates[name].depth);
    expect(response).toBeGreaterThan(0);
    if (file === 'gestures') {
      await page.locator('button[data-view=hands]').click();
      await expect(host).toHaveAttribute('data-view','hands');
      await page.locator('button[data-view=print]').click();
      await expect(host.locator('canvas')).toBeHidden();
      await expect(host.locator('img')).toHaveCSS('opacity','1');
      await page.locator('button[data-view=pair]').click();
      await expect(host.locator('canvas')).toBeVisible();
    }
  }
  expect(failed).toEqual([]);
});

test('a quarter-width pane can compare a sheet, its map and its projection by keyboard', async ({ page }) => {
  await page.setViewportSize({width:260,height:720});
  await page.goto('index.html?p=gestures.html');
  const f = page.frameLocator('.nv-page');
  await f.locator('a[href="sources.html#depth-vendanges"]').click();
  const desk = f.locator('.depth-viewer');
  await expect(desk).toHaveAttribute('data-layer','map');
  await expect(desk.locator('img')).toHaveAttribute('src',plates.vendanges.depth);
  await desk.locator('.dep-zoom').click();
  await expect(desk.locator('img')).toHaveCSS('filter','none');
  await desk.locator('[data-layer=points]').press('Enter');
  await desk.locator('input').press('End');
  await expect(desk.locator('input')).toHaveValue('40');
  await expect(desk.locator('canvas')).toBeVisible();
  await desk.locator('[data-step="-1"]').click();
  await expect(page).toHaveURL(/sources.html%23depth-cross/);
  await desk.locator('[data-layer=original]').click();
  await expect(desk.locator('img')).toHaveAttribute('src',plates.cross.src);
  expect(await desk.evaluate(el=>el.scrollWidth <= el.clientWidth+1)).toBe(true);
});

test('the Premiere preview and the Archive lead to the same theatre model', async ({page},info) => {
  test.skip(info.project.name !== 'desktop', 'The plan is the wide-screen menu.');
  const model = plates.opera;
  await page.goto('index.html');
  await page.locator('.pl-name[data-ch="premiere"]').first().focus();
  await expect(page.locator('.gx-src')).toContainText('Duclaux');
  await expect.poll(() => page.evaluate(files => files.every(file =>
    performance.getEntriesByName(new URL(file, location.href).href).length > 0),
    [model.src, model.depth])).toBe(true);

  await page.goto('index.html?p=walk.html%23archive');
  const f = page.frameLocator('.nv-page');
  const figure = f.locator('#pel-archive figure:has(a[href="sources.html#depth-opera"])');
  await expect(figure.locator('img')).toHaveAttribute('src',model.src);
  await figure.locator('a').click();
  await expect(f.locator('.dep-field img')).toHaveAttribute('src',model.depth);
  await expect(f.locator('.dep-ref')).toHaveAttribute('href','#img-rue-facade');
  await f.locator('button[data-layer=original]').click();
  await expect(f.locator('.dep-field img')).toHaveAttribute('src',model.src);
});

test('every plate decodes at its own source dimensions', async ({ page },info) => {
  test.skip(info.project.name !== 'desktop','One decoding pass per browser.');
  await page.goto('sources.html#depth-glade');
  await expect(page.locator('.dep-field')).toHaveClass(/has-relief/);
  const sizes = await page.evaluate(async rows => {
    async function size(src) {
      const im = new Image();
      im.src = src;
      await im.decode();
      return im.naturalWidth + '×' + im.naturalHeight;
    }
    const invalid = [];
    for (const p of rows) if (await size(p.src) !== await size(p.depth)) invalid.push(p.title);
    return invalid;
  },Object.values(plates));
  expect(sizes).toEqual([]);
  const axe = await new AxeBuilder({page}).include('.depth-viewer').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(axe.violations.map(v=>v.id)).toEqual([]);
});

test('failing graphics leave the print and map usable', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type,...args) {
      return type === 'webgl2' ? null : get.call(this,type,...args);
    };
  });
  await page.goto('gestures.html');
  await expect(page.locator('.ge-print img')).toHaveCSS('opacity','1');
  await page.goto('sources.html#depth-duet');
  await expect(page.locator('.dep-field img')).toHaveAttribute('src',plates.duet.depth);
  await expect(page.locator('[data-layer=points]')).toBeHidden();
  await page.locator('[data-layer=original]').click();
  await expect(page.locator('.dep-field img')).toHaveAttribute('src',plates.duet.src);
});

test('without scripts each plate has ordinary links to both files', async ({browser}) => {
  const page = await browser.newPage({javaScriptEnabled:false});
  await page.goto('/sources.html#depth-willy');
  await expect(page.locator('#depth-willy')).toBeVisible();
  await expect(page.locator('.depth-files a')).toHaveCount(Object.keys(plates).length*2);
  await page.close();
});
