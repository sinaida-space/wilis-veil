// Split entry: full-screen veil on home, quiet bottom notice on direct links,
// synchronous audio unlock, second-page dismissal, Escape, storage fallback and mobile layout.
import { test, expect } from '@playwright/test';

function watch(page) {
  const problems = [];
  page.on('pageerror', (e) => problems.push(`script error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  page.on('response', (r) => {
    if (r.url().startsWith('http://127.0.0.1:8790/') && r.status() >= 400) problems.push(`${r.status()} ${r.url()}`);
  });
  return problems;
}

const inFrame = (page) => page.frameLocator('iframe.nv-page');
const framePath = async (page) => {
  const f = page.frames().find((x) => x !== page.mainFrame() && x.url().startsWith('http'));
  return f ? new URL(f.url()).pathname.split('/').pop() + new URL(f.url()).hash : null;
};

test('home first visit shows the trimmed full screen and emits wv-enter', async ({ page }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    window.__enteredEvents = [];
    window.addEventListener('wv-enter', (e) => window.__enteredEvents.push(e.detail));
  });
  await page.goto('index.html', { waitUntil: 'load' });

  const gate = page.locator('#gate');
  await expect(gate).toBeVisible();
  await expect(page.locator('#gate-notice')).toHaveCount(0);
  await expect(gate.locator('#gate-title')).toHaveText('Wili’s Veil');
  await expect(gate.locator('#gate-line')).toHaveText('An interactive guide to Giselle, drawn from published sources.');
  await expect(gate.locator('.gate-hint')).toHaveText('You can change the sound in the header.');
  await expect(gate.locator('.gate-privacy')).toContainText('No first-party cookies, no tracking.');
  await expect(gate.locator('.gate-privacy a[href="privacy.html"]')).toHaveText('Privacy');
  await expect(gate.locator('.gate-privacy a[href="text.html"]')).toHaveText('Plain text');
  await expect(gate.locator('.gate-credit')).toBeVisible();

  // Removed copy and decoration stay absent.
  await expect(gate.locator('legend')).toHaveCount(0);
  await expect(gate.locator('.gate-about')).toHaveCount(0);
  await expect(gate.locator('.gate-skip')).toHaveCount(0);
  await expect(gate.locator('.gate-contact')).toHaveCount(0);

  const onBtn = gate.locator('#sound-on');
  const offBtn = gate.locator('#sound-off');
  // Each choice carries its speaker, on and crossed out.
  await expect(gate.locator('.seg svg')).toHaveCount(2);
  await expect(onBtn).toHaveText('Enter with sound');
  await expect(onBtn).toHaveAttribute('value', 'on');
  await expect(offBtn).toHaveText('Enter without sound');
  await expect(offBtn).toHaveAttribute('value', 'off');
  const onBox = await onBtn.boundingBox();
  const offBox = await offBtn.boundingBox();
  expect(onBox.height).toBeGreaterThanOrEqual(48);
  expect(offBox.height).toBeGreaterThanOrEqual(48);
  expect(Math.abs(onBox.width - offBox.width)).toBeLessThanOrEqual(2);

  // Nothing in storage before a choice.
  const before = await page.evaluate(() => ({
    sound: localStorage.getItem('wv-sound'),
    enteredL: localStorage.getItem('wv-entered'),
    enteredS: sessionStorage.getItem('wv-entered'),
  }));
  expect(before).toEqual({ sound: null, enteredL: null, enteredS: null });

  await offBtn.click();
  await expect(gate).toHaveCount(0, { timeout: 10_000 });
  const events = await page.evaluate(() => window.__enteredEvents);
  expect(events).toHaveLength(1);
  expect(events[0].sound).toBe('off');

  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('#gate')).toHaveCount(0);
  await expect(page.locator('#gate-notice')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('direct link shows the page and notice with nothing inert and no veil-overture request', async ({ page }) => {
  const problems = watch(page);
  const requests = [];
  page.on('request', (r) => requests.push(new URL(r.url()).pathname));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('index.html?p=ballet-101.html', { waitUntil: 'load' });
  await expect.poll(() => framePath(page)).toBe('ballet-101.html');
  await expect(inFrame(page).locator('h1').first()).toBeVisible();

  await expect(page.locator('#gate')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/\bwv-gating\b/);
  expect(requests.filter((p) => /veil-overture/.test(p))).toEqual([]);

  const notice = page.locator('#gate-notice');
  await expect(notice).toBeVisible();
  await expect(notice).toHaveAttribute('role', 'region');
  await expect(notice).toHaveAttribute('aria-label', 'Privacy and sound');
  await expect(notice).toContainText('No first-party cookies, no tracking.');
  await expect(notice.locator('a[href="privacy.html"]')).toHaveText('Privacy');
  await expect(notice.locator('button[value="on"]')).toHaveText('With sound');
  await expect(notice.locator('button[value="off"]')).toHaveText('Without sound');
  await expect(notice.locator('button svg.snd-i')).toHaveCount(2);

  const state = await page.evaluate(() => {
    const noticeEl = document.getElementById('gate-notice');
    const inertCount = [...document.body.querySelectorAll('*')].filter((el) => el.inert).length;
    const frameTab = document.querySelector('iframe.nv-page')?.getAttribute('tabindex');
    const stops = [...document.body.querySelectorAll('a[href], button, input, select, textarea, iframe, [tabindex]')].filter((el) =>
      el.tabIndex >= 0 && !el.disabled && el.getClientRects().length && getComputedStyle(el).visibility === 'visible');
    return {
      inertCount,
      frameTab,
      focusInsideNotice: !!(noticeEl && noticeEl.contains(document.activeElement)),
      lastTabStopInNotice: !!(noticeEl && stops.length && noticeEl.contains(stops.at(-1))),
      muted: window.WVShellAudio?.getMuted(),
      sound: localStorage.getItem('wv-sound'),
      enteredL: localStorage.getItem('wv-entered'),
      enteredS: sessionStorage.getItem('wv-entered'),
      hasCtx: !!window.__wvAudioCtx,
    };
  });
  expect(state).toEqual({
    inertCount: 0,
    frameTab: null,
    focusInsideNotice: false,
    lastTabStopInNotice: true,
    muted: true,
    sound: null,
    enteredL: null,
    enteredS: null,
    hasCtx: false,
  });

  // The notice stands on the opposite ground: dark on a light page (.nv-paper on <html>).
  await page.goto('index.html?p=sources.html', { waitUntil: 'load' });
  await expect.poll(() => framePath(page)).toBe('sources.html');
  await expect(page.locator('html')).toHaveClass(/\bnv-paper\b/);
  const lightStyle = await page.locator('#gate-notice').evaluate((el) => {
    const s = getComputedStyle(el);
    return { bg: s.backgroundColor, color: s.color, shadow: s.boxShadow, borderTop: s.borderTopStyle };
  });
  expect(lightStyle).toEqual({
    bg: 'rgb(16, 24, 32)',
    color: 'rgb(241, 247, 253)',
    shadow: 'none',
    borderTop: 'none',
  });
  expect(problems).toEqual([]);
});

test('standalone direct page outside the frame shows the notice with no veil-overture request', async ({ page }) => {
  const problems = watch(page);
  const requests = [];
  page.on('request', (r) => requests.push(new URL(r.url()).pathname));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('ballet-101.html', { waitUntil: 'load' });
  await expect(page.locator('#gate')).toHaveCount(0);
  await expect(page.locator('#gate-notice')).toBeVisible();
  expect(requests.filter((p) => /veil-overture/.test(p))).toEqual([]);
  expect(await page.evaluate(() => [...document.body.querySelectorAll('*')].filter((el) => el.inert).length)).toBe(0);
  expect(problems).toEqual([]);
});

test('notice With sound unlocks the shared AudioContext synchronously and persists across reload', async ({ page }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    window.__ctxInEnter = null;
    window.addEventListener('wv-enter', () => {
      window.__ctxInEnter = window.__wvAudioCtx ? window.__wvAudioCtx.state : null;
    });
  });

  await page.goto('index.html?p=ballet-101.html', { waitUntil: 'load' });
  await expect.poll(() => framePath(page)).toBe('ballet-101.html');
  const notice = page.locator('#gate-notice');
  await expect(notice).toBeVisible();

  await notice.locator('button[value="on"]').click();
  await expect(notice).toHaveCount(0);

  const after = await page.evaluate(() => ({
    ctxInEnter: window.__ctxInEnter,
    hasCtx: !!window.__wvAudioCtx,
    muted: window.WVShellAudio?.getMuted(),
    sound: localStorage.getItem('wv-sound'),
    entered: localStorage.getItem('wv-entered'),
  }));
  expect(after.ctxInEnter).not.toBeNull();
  expect(after.hasCtx).toBe(true);
  expect(after.muted).toBe(false);
  expect(after.sound).toBe('on');
  expect(after.entered).toBe('1');

  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('#gate-notice')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('notice Without sound remembers off and stays gone on reload', async ({ page }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('index.html?p=ballet-101.html', { waitUntil: 'load' });
  await expect.poll(() => framePath(page)).toBe('ballet-101.html');
  const notice = page.locator('#gate-notice');
  await expect(notice).toBeVisible();

  await notice.locator('button[value="off"]').click();
  await expect(notice).toHaveCount(0);

  const after = await page.evaluate(() => ({
    hasCtx: !!window.__wvAudioCtx,
    muted: window.WVShellAudio?.getMuted(),
    sound: localStorage.getItem('wv-sound'),
    entered: localStorage.getItem('wv-entered'),
  }));
  expect(after).toEqual({ hasCtx: false, muted: true, sound: 'off', entered: '1' });

  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('#gate-notice')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('header speaker answers the notice and removes it', async ({ page }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('index.html?p=ballet-101.html', { waitUntil: 'load' });
  await expect.poll(() => framePath(page)).toBe('ballet-101.html');
  await expect(page.locator('#gate-notice')).toBeVisible();

  await page.locator('.nv-bar .nv-sound').click();
  await expect(page.locator('#gate-notice')).toHaveCount(0);
  const after = await page.evaluate(() => ({
    hasCtx: !!window.__wvAudioCtx,
    muted: window.WVShellAudio?.getMuted(),
    sound: localStorage.getItem('wv-sound'),
    entered: localStorage.getItem('wv-entered'),
  }));
  expect(after).toEqual({ hasCtx: true, muted: false, sound: 'on', entered: '1' });

  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('#gate-notice')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('using the page before an answer brings sound in at a tenth, keeps the notice, and a second page removes it', async ({ page }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const state = () => page.evaluate(() => ({
    muted: window.WVShellAudio?.getMuted(),
    vol: window.WVShellAudio?.getSiteVolume(),
    sound: localStorage.getItem('wv-sound'),
    hasCtx: !!window.__wvAudioCtx,
  }));

  await page.goto('index.html?p=ballet-101.html', { waitUntil: 'load' });
  await expect.poll(() => framePath(page)).toBe('ballet-101.html');
  await expect(page.locator('#gate-notice')).toBeVisible();

  // Scrolling alone stays silent: browsers allow sound only after a click, a touch or a key.
  await inFrame(page).locator('body').evaluate(() => window.scrollBy(0, 200));
  await page.waitForTimeout(200);
  expect(await state()).toMatchObject({ muted: true, sound: null, hasCtx: false });
  await inFrame(page).locator('body').evaluate(() => window.scrollTo(0, 0));

  await inFrame(page).locator('h1').first().click();
  await expect.poll(state).toEqual({ muted: false, vol: 0.1, sound: 'on', hasCtx: true });
  await expect(page.locator('#gate-notice')).toBeVisible();

  // Opening a second page removes the notice and keeps the quiet sound.
  await page.locator('.nv-bar .nv-menu').click();
  await page.locator('#menu a[href="sources.html"]').first().click();
  await expect.poll(() => framePath(page)).toBe('sources.html');
  await expect(page.locator('#gate-notice')).toHaveCount(0);
  expect(await state()).toMatchObject({ muted: false, vol: 0.1, sound: 'on' });

  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('#gate-notice')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('Without sound silences the quiet start and is remembered', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('index.html?p=ballet-101.html', { waitUntil: 'load' });
  await expect.poll(() => framePath(page)).toBe('ballet-101.html');
  await inFrame(page).locator('h1').first().click();
  await expect.poll(() => page.evaluate(() => window.WVShellAudio?.getMuted())).toBe(false);
  await page.locator('#gate-notice button[value="off"]').click();
  await expect(page.locator('#gate-notice')).toHaveCount(0);
  expect(await page.evaluate(() => [window.WVShellAudio?.getMuted(), localStorage.getItem('wv-sound')])).toEqual([true, 'off']);
  await page.reload({ waitUntil: 'load' });
  await inFrame(page).locator('h1').first().click();
  expect(await page.evaluate(() => window.WVShellAudio?.getMuted())).toBe(true);
});

test('notice at 390 has 48px side-by-side buttons and does not cover the footer last line', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'viewport is set explicitly here');
  const problems = watch(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });

  // Inside the shell (index.html?p=ballet-101.html).
  await page.goto('index.html?p=ballet-101.html', { waitUntil: 'load' });
  await expect.poll(() => framePath(page)).toBe('ballet-101.html');
  const notice = page.locator('#gate-notice');
  await expect(notice).toBeVisible();

  const copyBox = await notice.locator('.gn-copy').boundingBox();
  const onBox = await notice.locator('button[value="on"]').boundingBox();
  const offBox = await notice.locator('button[value="off"]').boundingBox();
  const noticeBox = await notice.boundingBox();
  expect(copyBox.y + copyBox.height).toBeLessThanOrEqual(onBox.y + 1);
  expect(Math.abs(onBox.y - offBox.y)).toBeLessThanOrEqual(2);
  expect(Math.abs(onBox.width - offBox.width)).toBeLessThanOrEqual(2);
  expect(onBox.height).toBeGreaterThanOrEqual(48);
  expect(offBox.height).toBeGreaterThanOrEqual(48);
  expect(onBox.x).toBeGreaterThanOrEqual(23.5);
  expect(390 - (offBox.x + offBox.width)).toBeGreaterThanOrEqual(23.5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  const shellFooterBottom = await page.evaluate(() => {
    const f = document.querySelector('iframe.nv-page');
    const d = f.contentDocument;
    d.scrollingElement.scrollTop = d.scrollingElement.scrollHeight;
    const p = d.querySelector('footer.wv-foot .wv-legal p');
    return f.getBoundingClientRect().top + p.getBoundingClientRect().bottom;
  });
  expect(shellFooterBottom).toBeLessThanOrEqual(noticeBox.y + 1);

  // Standalone page outside the frame (ballet-101.html).
  await page.goto('ballet-101.html', { waitUntil: 'load' });
  await expect(notice).toBeVisible();
  const standaloneNoticeBox = await notice.boundingBox();
  const standaloneFooterBottom = await page.evaluate(() => {
    document.scrollingElement.scrollTop = document.scrollingElement.scrollHeight;
    const p = document.querySelector('footer.wv-foot .wv-legal p');
    return p.getBoundingClientRect().bottom;
  });
  expect(standaloneFooterBottom).toBeLessThanOrEqual(standaloneNoticeBox.y + 1);
  expect(problems).toEqual([]);
});

test('Escape ignores open dialogs, closes the notice as off, and restores focus to the header speaker', async ({ page }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('index.html?p=ballet-101.html', { waitUntil: 'load' });
  await expect.poll(() => framePath(page)).toBe('ballet-101.html');
  const notice = page.locator('#gate-notice');
  await expect(notice).toBeVisible();

  // While a dialog (#menu) is open, Escape closes the dialog and leaves the notice open.
  await page.locator('.nv-bar .nv-menu').click();
  await expect(page.locator('#menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu')).toBeHidden();
  await expect(notice).toBeVisible();

  // With focus inside the notice and no dialog open, Escape closes it as off and moves focus to the header speaker.
  await notice.locator('button[value="off"]').focus();
  await page.keyboard.press('Escape');
  await expect(notice).toHaveCount(0);
  await expect(page.locator('.nv-bar .nv-sound')).toBeFocused();
  expect(await page.evaluate(() => ({
    sound: localStorage.getItem('wv-sound'),
    entered: localStorage.getItem('wv-entered'),
  }))).toEqual({ sound: 'off', entered: '1' });

  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('#gate-notice')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('notice hides in print, respects exempt pages, and keeps memory choice when storage is blocked', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });

  // Exempt pages stay clear of both #gate and #gate-notice.
  for (const exempt of ['privacy.html', 'text.html']) {
    await page.goto(exempt, { waitUntil: 'load' });
    await expect(page.locator('#gate')).toHaveCount(0);
    await expect(page.locator('#gate-notice')).toHaveCount(0);
  }

  // Printing hides the notice while open.
  await page.goto('index.html?p=ballet-101.html', { waitUntil: 'load' });
  await expect(page.locator('#gate-notice')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#gate-notice')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await expect(page.locator('#gate-notice')).toBeVisible();
  await context.close();

  // Blocked storage keeps the choice in memory across pages with no errors.
  const privCtx = await browser.newContext();
  const privPage = await privCtx.newPage();
  const privProblems = watch(privPage);
  await privPage.emulateMedia({ reducedMotion: 'reduce' });
  await privPage.addInitScript(() => {
    const blocked = () => { throw new DOMException('Blocked', 'SecurityError'); };
    Object.defineProperty(window, 'localStorage', { get: blocked, configurable: true });
    Object.defineProperty(window, 'sessionStorage', { get: blocked, configurable: true });
  });
  await privPage.goto('index.html?p=ballet-101.html', { waitUntil: 'load' });
  await expect.poll(() => framePath(privPage)).toBe('ballet-101.html');
  await expect(privPage.locator('#gate-notice')).toBeVisible();
  await privPage.locator('#gate-notice button[value="off"]').click();
  await expect(privPage.locator('#gate-notice')).toHaveCount(0);

  await privPage.locator('.nv-bar .nv-menu').click();
  await privPage.locator('#menu a[href="sources.html"]').first().click();
  await expect.poll(() => framePath(privPage)).toBe('sources.html');
  await expect(privPage.locator('#gate-notice')).toHaveCount(0);
  expect(problems).toEqual([]);
  expect(privProblems).toEqual([]);
  await privCtx.close();
});

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)

test('pages for reading sound like a library and never play the ballet', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('wv-sound', 'on'); localStorage.setItem('wv-entered', '1'); });
  const loaded = [];
  page.on('request', (r) => { if (/library-air\.js|sound-lab\.js/.test(r.url())) loaded.push(r.url().split('/').pop()); });
  for (const name of ['versions.html', 'sources.html', 'lineage.html', 'through-the-veil.html']) {
    loaded.length = 0;
    await page.goto('index.html?p=' + name, { waitUntil: 'load' });
    await expect.poll(() => framePath(page)).toBe(name);
    await inFrame(page).locator('h1').first().click();
    await expect.poll(() => loaded.includes('library-air.js')).toBe(true);
    expect(loaded).not.toContain('sound-lab.js');
  }
});

test('the hall is heard only while the index is open', async ({ page }) => {
  // Every output that reaches the speakers from the index itself (the hall); a page plays through its own output.
  await page.addInitScript(() => {
    localStorage.setItem('wv-sound', 'on'); localStorage.setItem('wv-entered', '1');
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (to, ...rest) {
      if (to === this.context.destination && window === window.top && !this.win) {
        const meter = this.context.createAnalyser(); meter.fftSize = 16384; connect.call(this, meter);
        (window.hallMeters ||= []).push(meter);
      }
      return connect.call(this, to, ...rest);
    };
  });
  const hall = () => page.evaluate(() => Math.max(-120, ...(window.hallMeters || []).filter((m) => m.context.state === 'running').map((m) => {
    const d = new Float32Array(m.fftSize); m.getFloatTimeDomainData(d);
    return 10 * Math.log10(d.reduce((s, x) => s + x * x, 0) / d.length + 1e-12);
  })));
  const open = (name) => page.evaluate((href) => {
    const a = document.createElement('a'); a.href = href; document.querySelector('#menu').append(a); a.click(); a.remove();
  }, name);
  // The first tap comes only on the page: what the hall had asked for before must not start there.
  await page.goto('index.html', { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  await open('sources.html');
  await expect.poll(() => framePath(page)).toBe('sources.html');
  await inFrame(page).locator('h1').first().click();
  await page.waitForTimeout(3000);
  expect(await hall()).toBeLessThan(-90);
  // Home and away again, with the hall really sounding in between.
  await page.locator('.nv-bar a').first().click();
  await expect.poll(hall, { timeout: 10000 }).toBeGreaterThan(-70);
  await open('giselles.html');
  await expect.poll(() => framePath(page)).toBe('giselles.html');
  await expect.poll(hall, { timeout: 10000 }).toBeLessThan(-90);
});
