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

test('a poster field stays open after reloading its shared address', async ({ page }) => {
  const problems = watch(page);
  await page.goto('another.html');
  await inFrame(page).locator('#bb-folklore summary').click();
  await expect.poll(() => shown(page)).toBe('another.html#bb-folklore');
  await page.reload();
  await expect(inFrame(page).locator('#bb-folklore details')).toHaveJSProperty('open', true);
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
  await expect(inFrame(page).locator('html')).toHaveClass(/\bready\b/);
  await inFrame(page).locator('#next').click();
  await expect.poll(() => shown(page)).toBe('theatre.html#scene-2');
  await page.goBack();
  await expect.poll(() => shown(page)).toBe('theatre.html#scene-1');
  await expect(inFrame(page).locator('#title')).toHaveText('Dawn on the hill');
  await page.goForward();
  await expect.poll(() => shown(page)).toBe('theatre.html#scene-2');
  await expect(inFrame(page).locator('#title')).toHaveText('Two doors');
  await page.reload();
  await expect.poll(() => framePath(page)).toBe('theatre.html#scene-2');
  await expect.poll(() => shown(page)).toBe('theatre.html#scene-2');
  expect(problems).toEqual([]);
});

test('a scene note has a shareable address and a text equivalent', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('theatre.html');
  const stage = inFrame(page);
  await stage.locator('#choose').selectOption('7');
  await expect(stage.locator('#title')).toHaveText('The grave');
  if (await stage.locator('#open').isVisible()) await stage.locator('#open').click();
  const choice = stage.locator('#more button').first();
  const id = await choice.getAttribute('data-id');
  await choice.click();
  await expect.poll(() => shown(page)).toBe('theatre.html#scene-8/' + id);
  await page.goBack();
  await expect.poll(() => shown(page)).toBe('theatre.html#scene-8');
  await expect(stage.locator('#note')).toBeHidden();
  await page.goForward();
  await expect.poll(() => shown(page)).toBe('theatre.html#scene-8/' + id);
  await expect(stage.locator('#note')).toBeVisible();
  await expect(stage.locator('#notes-disclosure')).toHaveJSProperty('open', true);
  await page.reload();
  await expect(stage.locator('#note')).toBeVisible();
  await expect(stage.locator('#note')).toHaveAttribute('data-id', id);
  await expect(stage.locator('#text-note')).toHaveAttribute('href', 'text.html#layer-' + id);
  await expect(page.locator('.nv-here b')).toHaveText('Act II');
});

test('readings filter locally and publisher links leave the guide in place', async ({ page, context }) => {
  await page.goto('sources.html#reading-by-topic');
  const f = inFrame(page);
  const search = f.locator('#reading-query');
  await expect(search).toBeVisible();
  const total = await f.locator('h3[id^=reading-] + p + ul > li').count();
  await search.fill('Cérvellati 1843');
  await expect(f.locator('#reading-count')).toHaveText(`1 of ${total} readings`);
  await expect(f.locator('.reading-topics li:visible')).toHaveText([/How the ballet travelled/]);
  await search.fill('unmatchedword');
  await expect(f.locator('#reading-count')).toContainText('No matches');
  await f.locator('#clear-query').click();
  await expect(search).toBeFocused();
  await expect(f.locator('#reading-count')).toHaveText(`${total} of ${total} readings`);
  const link = f.locator('#reading-routes + p + ul a').first();
  const destination = await link.getAttribute('href');
  await context.route(destination, (r) => r.fulfill({ contentType: 'text/html', body: 'Test record' }));
  const [record] = await Promise.all([page.waitForEvent('popup'), link.click()]);
  await expect(record).toHaveURL(destination);
  await record.close();
  expect(shown(page)).toBe('sources.html#reading-by-topic');
});

test('a reader can go from a production to a study and jump between sections in a narrow pane', async ({ page }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('versions.html');
  const f = inFrame(page);
  await f.locator('#production').selectOption('khan');
  await f.locator('a.vs-claims[href="#khan"]').click();
  await expect.poll(() => shown(page)).toBe('versions.html#khan');
  await expect(f.locator('#khan')).toBeInViewport();
  await page.setViewportSize({ width: 280, height: 720 });
  await f.locator('.study-controls select').first().selectOption('#khan-hilarion');
  await expect.poll(() => shown(page)).toBe('versions.html#khan-hilarion');
  await page.reload();
  await expect(f.locator('#khan-hilarion')).toBeInViewport();
  await expect(f.locator('.study-controls select').first()).toHaveValue('#khan-hilarion');
  await f.locator('.study-next a[href="#studies"]').first().click();
  await f.locator('.print-toggle').click();
  await expect(f.locator('.duet.whole')).toBeVisible();
  expect(await f.locator('body').evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(problems).toEqual([]);
});

test('legacy study links stay on their parent page and point at the named passage', async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 600 });
  for (const [hash, owner] of [['studio-weight', 'giselles'], ['khan-hilarion', 'versions']]) {
    await page.goto('remade.html#' + hash);
    await expect.poll(() => shown(page)).toBe(owner + '.html#' + hash);
    await expect(inFrame(page).locator('#' + hash)).toBeInViewport();
    await page.reload();
    await expect(inFrame(page).locator('#' + hash)).toBeInViewport();
  }
});

test('a direct Archive link leaves the home plan, stations and Backstage unloaded', async ({ page }) => {
  const requests = [];
  page.on('request', r => requests.push(new URL(r.url()).pathname));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('walk.html#archive');
  await expect(inFrame(page).locator('#pel-archive [data-st="smith"]')).toBeVisible();
  const deferred = ['plan-lines.json', 'scene-engine.js', 'acts.js', 'build-worker.js', 'deadance.js', 'light.js', 'beams.js', 'atlas.js', 'versions.js', 'sections.js'];
  expect(requests.filter(p => deferred.includes(p.split('/').pop()))).toEqual([]);
  expect(requests.filter(p => p.startsWith('/assets/acts/') || /media\/(pit-|rue-|bs-)/.test(p))).toEqual([]);
  await page.locator('.nv-mark').click();
  await expect(page.locator('.pl-names')).toBeAttached();
  expect(requests.filter(p => p === '/js/plan-lines.json')).toHaveLength(1);
});

test('the room list works even when a label is outside the projected hall', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('walk.html#hall');
  const f = inFrame(page);
  await f.locator('.pel-rooms [data-room=archive]').click();
  await expect.poll(() => shown(page)).toBe('walk.html#archive');
  await f.locator('#pel-archive [data-st="smith"]').click();
  await expect.poll(() => shown(page)).toBe('walk.html#essay-smith');
  await f.locator('#stories .vs-next').click();
  await expect.poll(() => shown(page)).toBe('walk.html#essay-mime');
  await page.goBack();
  await expect.poll(() => shown(page)).toBe('walk.html#archive');
  await page.goBack();
  await expect.poll(() => shown(page)).toBe('walk.html#hall');

  await page.goto('walk.html#essay-smith');
  await f.locator('#stories .vs-next').click();
  await expect.poll(() => shown(page)).toBe('walk.html#essay-mime');
  await f.locator('#stories .vs-close').click();
  await expect.poll(() => shown(page)).toBe('walk.html#archive');
});

test('the final scene has an accessible route into the comparison of endings', async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 560 });
  await page.goto('theatre.html#scene-11');
  const endings = inFrame(page).getByRole('link', { name: 'Compare endings' });
  await endings.scrollIntoViewIfNeeded();
  await expect(endings).toBeInViewport();
  await endings.click();
  await expect.poll(() => shown(page)).toBe('walk.html#essay-atlas');
  await expect(inFrame(page).locator('#st-h')).toContainText(/endings/i);
});

test('a reading has a stable address and can be found by language and author', async ({ page }) => {
  await page.goto('sources.html#reading-by-topic');
  const f = inFrame(page);
  await f.locator('#reading-language').selectOption('Russian');
  await f.locator('#reading-query').fill('Khan 2021');
  const ref = f.locator('#reading-ryzhakova-2021 .reading-ref');
  await expect(f.locator('li[data-language]:visible')).toHaveCount(1);
  await ref.click();
  await expect.poll(() => shown(page)).toBe('sources.html#reading-ryzhakova-2021');
  await page.reload();
  await expect(ref).toBeInViewport();
  await ref.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await f.getByRole('button', { name: 'Copy citation' }).click();
  const citation = f.locator('.reading-manual');
  await expect(citation).toHaveValue(/^Рыжакова.*https:\/\/journals\.iea\.ras\.ru/);
  await expect(citation).not.toHaveValue(/Permalink|↗|Copy citation/);
  await f.locator('#reading-ryzhakova-2021 .reading-topics-link').click();
  await expect.poll(() => shown(page)).toBe('sources.html#reading-by-topic');
  await expect(f.locator('#reading-query')).toBeInViewport();
  await f.locator('#reading-query').fill('Рыжакова');
  await expect(ref).toBeVisible();
  await f.locator('#clear-query').click();
  await f.locator('#reading-language').selectOption('Hebrew');
  await f.locator('#reading-query').fill('Perlstein');
  await expect(f.locator('#reading-perlstein-kaduri-2000 [lang=he][dir=rtl]')).toBeVisible();
});

test('a desktop pane can shrink without clipping chapter names or the menu', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'exercises desktop resizing');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('index.html');
  await page.evaluate(() => document.fonts.ready);
  const chapters = page.locator('#ov .gx-t');
  for (const width of [320, 240]) {
    await page.setViewportSize({ width, height: 820 });
    await expect(chapters.first()).toBeVisible();
    // The title buttons can clip their own contents even if the body fits.
    await expect.poll(() => chapters.evaluateAll((buttons) =>
      buttons.filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent)
    )).toEqual([]);
  }
  await page.locator('#ov .gx-menu').click();
  await expect(page.locator('.mn-close')).toBeInViewport({ ratio: 1 });
  await page.locator('#menu a[href="versions.html"]').click();
  await expect(page.locator('.nv-bar .nv-menu')).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(() => shown(page)).toBe('versions.html');
});

test('home stays at the top level and the menu keeps keyboard focus', async ({ page }) => {
  await page.goto('index.html?p=index.html');
  await expect(page.locator('#ov')).toBeVisible();
  await page.locator('#ov .gx-menu').focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('#ov')).toBeVisible();
  expect(shown(page)).toBeNull();
  expect(await framePath(page)).toBeNull();
  await page.locator('#ov .gx-menu').click();
  await expect(page.locator('#mn-title')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#menu a').last()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('.mn-close')).toBeFocused();
  await page.locator('#menu a[href="another.html"]').click();
  await expect(inFrame(page).locator('#bb-folklore')).toBeAttached();
  await page.goBack();
  await expect(page.locator('#ov')).toBeVisible();
  await page.locator('#ov .gx-menu').focus();
  await page.keyboard.press('Escape');
  await expect.poll(() => shown(page)).toBe('another.html');
  await expect(page.locator('#ov')).toBeHidden();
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
    ['theatre.html#scene-9', 'Scenes', 'Act II'],
    ['walk.html#essay-gautier-letter', 'Research & archive', 'Archive'],
    ['through-the-veil.html', 'Versions & cast', 'Through the veil'],
    ['pit.html', 'The score', 'Orchestra pit'],
    ['another.html', 'Research & archive', 'From the other side'],
    ['walk.html#rue', 'Explore the theatre', 'Rue Le Peletier'],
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
    for (const route of ['index.html', 'theatre.html#scene-1', 'walk.html#hall', 'ballet-101.html', 'versions.html#khan', 'sources.html#reading-by-topic', 'gramophone.html']) {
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

test('a cold load of versions.html#v-ek opens the Mats Ek sheet', async ({ page }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('versions.html#v-ek');
  await expect.poll(() => shown(page)).toBe('versions.html#v-ek');
  const f = inFrame(page);
  await expect(f.locator('#versions')).toBeVisible();
  await expect(f.locator('#vs-h')).toHaveText('Mats Ek');
  expect(problems).toEqual([]);
});

test('a comparison pair works in the shell, copies its direct address and returns from a sheet', async ({ page }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('versions.html#pair/coralli/inger');
  await expect.poll(() => shown(page)).toBe('versions.html#pair/coralli/inger');
  const f = inFrame(page);
  await expect(f.locator('#cr-pair-a')).toHaveValue('coralli');
  await expect(f.locator('#cr-pair-b')).toHaveValue('inger');
  await expect(f.locator('#cr-pair')).toBeInViewport();
  await expect.poll(async () => {
    const selTop = await f.locator('#cr-pair-a').evaluate((el) => el.getBoundingClientRect().top);
    return page.evaluate((top) => {
      const bar = document.querySelector('.nv-bar')?.getBoundingClientRect();
      const iframe = document.querySelector('iframe.nv-page')?.getBoundingClientRect();
      if (!bar || !iframe) return false;
      const absTop = iframe.top + top;
      return top >= 0 && absTop >= bar.bottom && absTop < window.innerHeight / 2;
    }, selTop);
  }).toBe(true);
  await expect(f.locator('#lw-h')).not.toBeFocused();

  await f.locator('#cr-pair-a').selectOption('ek');
  await expect.poll(() => shown(page)).toBe('versions.html#pair/ek/inger');

  await f.locator('#cr-pair').evaluate(() => {
    window._copied = '';
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text) => { window._copied = text; } },
      configurable: true,
    });
  });
  await f.locator('#cr-pair [data-copy]').click();
  await expect(f.locator('#cr-pair [data-copy]')).toHaveText('Link copied');
  const copied = await f.locator('#cr-pair').evaluate(() => window._copied);
  expect(copied).toMatch(/\/versions\.html#pair\/ek\/inger$/);
  expect(copied).not.toContain('index.html?p=');

  await f.locator('#cr-pair [data-side="b"]').click();
  await expect(f.locator('#versions')).toBeVisible();
  await expect.poll(() => shown(page)).toBe('versions.html#v-inger');
  await f.locator('#versions .vs-close').click();
  await expect(f.locator('#versions')).toBeHidden();
  await expect.poll(() => shown(page)).toBe('versions.html#pair/ek/inger');

  await f.locator('#cr-pair [data-side="b"]').click();
  await expect(f.locator('#versions')).toBeVisible();
  await page.goBack();
  await expect(f.locator('#versions')).toBeHidden();
  await expect.poll(() => shown(page)).toBe('versions.html#pair/ek/inger');
  expect(problems).toEqual([]);
});

test('an encoded malformed comparison hash opens Versions in the shell, never home', async ({ page }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const target of [
    'versions.html#pair/%63oralli/inger',
    'index.html?p=' + encodeURIComponent('versions.html#pair/%63oralli/inger'),
  ]) {
    await page.goto(target);
    await expect.poll(() => shown(page)).toBe('versions.html');
    await expect.poll(() => framePath(page)).toBe('versions.html');
    await expect(page.locator('#ov')).toBeHidden();
    const f = inFrame(page);
    await expect(f.locator('h1').first()).toContainText('Versions');
    await expect(f.locator('#cr-pair-a')).toHaveValue('coralli');
    await expect(f.locator('#cr-pair-b')).toHaveValue('khan');
  }
  expect(problems).toEqual([]);
});

// Opens the diary from Versions by the menu, writes a word, and answers the browser's question with `answer.stay`.
async function diaryWithWords(page, answer) {
  await page.goto('versions.html');
  await expect.poll(() => framePath(page)).toBe('versions.html');
  await page.locator('.nv-bar .nv-menu').click();
  await page.locator('#menu a[href="on-watching-diary.html"]').click();
  await expect.poll(() => framePath(page)).toBe('on-watching-diary.html');
  await expect(page.locator('.wv-breath.in')).toHaveCount(0);
  const word = inFrame(page).locator('[id="before.feel"]');
  await word.click();
  await word.fill('Still here');
  page.on('dialog', async (d) => { answer.asked++; if (answer.stay) await d.dismiss(); else await d.accept(); });
  return word;
}
async function stillInDiary(page, word) {
  await page.waitForTimeout(1500);   // the diary answers a cancelled departure after a second
  expect(shown(page)).toBe('on-watching-diary.html');
  expect(await framePath(page)).toBe('on-watching-diary.html');
  await expect(page.locator('.nv-here')).toContainText('Afterimage');
  await expect(word).toHaveValue('Still here');
  await expect(page.locator('.wv-breath.in')).toHaveCount(0);
  await expect(page.locator('iframe.nv-page.wv-out')).toHaveCount(0);
}

test('Back out of a diary with words asks once, and Stay keeps them', async ({ page }) => {
  const problems = watch(page), answer = { stay: true, asked: 0 };
  const word = await diaryWithWords(page, answer);
  await page.evaluate(() => { history.back(); });
  await expect.poll(() => answer.asked).toBe(1);
  await stillInDiary(page, word);
  expect(answer.asked).toBe(1);
  expect(problems).toEqual([]);
});

test('Leave on Back out of a diary with words opens the page before it', async ({ page }) => {
  const answer = { stay: false, asked: 0 };
  await diaryWithWords(page, answer);
  await page.evaluate(() => { history.back(); });
  await expect.poll(() => framePath(page)).toBe('versions.html');
  await expect.poll(() => shown(page)).toBe('versions.html');
  expect(answer.asked).toBe(1);
});

test('a chapter chosen over a diary with words asks once, and Stay restores the address', async ({ page }) => {
  const problems = watch(page), answer = { stay: true, asked: 0 };
  const word = await diaryWithWords(page, answer);
  await page.locator('.nv-bar .nv-menu').click();
  await page.locator('#menu a.mn-a[href="table.html"]').click();
  await expect.poll(() => answer.asked).toBe(1);
  await stillInDiary(page, word);
  expect(answer.asked).toBe(1);
  expect(problems).toEqual([]);
});

test('/ opens My guide from a chapter with focus inside the frame', async ({ page }) => {
  const problems = watch(page);
  await page.goto('ballet-101.html');
  await expect.poll(() => framePath(page)).toBe('ballet-101.html');
  await expect(page.locator('iframe.nv-page')).toHaveAttribute('title', /Ballet 101/);
  const link = inFrame(page).locator('#main a[href]').first();
  await link.focus();
  await expect(link).toBeFocused();
  await page.keyboard.press('/');
  await expect(page.locator('#my-guide')).toHaveJSProperty('open', true);
  await expect(page.locator('#my-guide input[type="search"]')).toBeFocused();
  expect(problems).toEqual([]);
});

test('with storage throwing, one entry choice lasts while moving between chapters', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });
    const blocked = () => { throw new DOMException('Blocked', 'SecurityError'); };
    Object.defineProperty(window, 'localStorage', { get: blocked, configurable: true });
    Object.defineProperty(window, 'sessionStorage', { get: blocked, configurable: true });
  });
  await page.goto('ballet-101.html');
  await expect(page.locator('#gate-notice')).toBeVisible();
  await page.locator('#gate-notice button[value="off"]').click();
  await expect(page.locator('#gate-notice')).toHaveCount(0);
  await expect.poll(() => framePath(page)).toBe('ballet-101.html');
  await expect(inFrame(page).locator('#gate-notice')).toHaveCount(0);
  await page.locator('.nv-bar .nv-menu').click();
  await page.locator('#menu a[href="another.html"]').click();
  await expect.poll(() => framePath(page)).toBe('another.html');
  await expect(page.locator('#gate-notice')).toHaveCount(0);
  await expect(inFrame(page).locator('#gate-notice')).toHaveCount(0);
  await page.locator('.nv-bar .nv-menu').click();
  await page.locator('#menu a[href="sources.html"]').first().click();
  await expect.poll(() => framePath(page)).toBe('sources.html');
  await expect(page.locator('#gate-notice')).toHaveCount(0);
  await expect(inFrame(page).locator('#gate-notice')).toHaveCount(0);
  expect(problems).toEqual([]);
  await context.close();
});

for (const file of ['theatre.html', 'ballet-101.html', 'auditorium.html', 'pit.html', 'versions.html', 'giselles.html']) {
  test(`${file} prints dark text without its backdrop`, async ({ page }) => {
    await page.addInitScript(() => { try { localStorage.setItem('wv-sound', 'off'); } catch { /* blocked */ } });
    await page.goto('index.html?p=' + file);
    await expect.poll(async () => (await framePath(page))?.split('#')[0]).toBe(file);   // the scenes add their own #scene-1
    await page.emulateMedia({ media: 'print' });
    const pale = await inFrame(page).locator('body').evaluate((body) => [...body.querySelectorAll('main *, .ev *')].filter((e) => {
      if (![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || !e.checkVisibility()) return false;
      const [r, g, b] = getComputedStyle(e).color.match(/[\d.]+/g).map(Number);
      return Math.max(r, g, b) > 120;
    }).map((e) => e.textContent.trim().slice(0, 40)));
    expect(pale).toEqual([]);
    for (const drawing of await inFrame(page).locator('#c, #pel-canvas').all()) await expect(drawing).toBeHidden();
  });
}

test('Ctrl+P prints the open chapter once', async ({ page }) => {
  await page.addInitScript(() => { window.printed = 0; window.print = () => { window.printed++; }; });
  await page.goto('index.html?p=sources.html');
  await expect.poll(() => framePath(page)).toBe('sources.html');
  await expect(page.locator('iframe.nv-page')).toHaveAttribute('title', /Sources/);
  await page.keyboard.press('Control+p');
  expect(await page.evaluate(() => window.printed)).toBe(0);
  expect(await inFrame(page).locator('body').evaluate(() => window.printed)).toBe(1);
});

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
