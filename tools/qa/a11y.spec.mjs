// Accessibility, progressive enhancement, reduced-motion, high-contrast, keyboard and privacy control checks.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { exhibitionPages } from '../site.mjs';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      sessionStorage.setItem('wv-entered', '1');
      sessionStorage.setItem('wv-veil', '1');
    } catch (e) { /* storage unavailable */ }
  });
});

const AXE_PAGES = [
  'index.html',
  'privacy.html',
  'sources.html',
  'giselles.html',
  'text.html',
  'ballet-101.html',
  'versions.html',
  'through-the-veil.html',
  'another.html',
  'gramophone.html',
  ...exhibitionPages(),
];

const PHONE_AXE_PAGES = new Set(['index.html', 'giselles.html', 'versions.html', 'gramophone.html', 'sources.html', 'ballet-101.html', 'privacy.html', 'text.html', 'through-the-veil.html']);

for (const file of AXE_PAGES) {
  test(`axe WCAG 2.1 A/AA has no critical or serious violations on ${file}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop' && !PHONE_AXE_PAGES.has(file), 'run full axe set on desktop and key pages on phone');
    await page.goto(file, { waitUntil: 'load' });
    await page.waitForTimeout(800);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const severe = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    expect(
      severe.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s) — ${v.help}`),
      `${file} (${info.project.name}) severe axe violations`
    ).toEqual([]);
  });
}

test('first-visit gate passes axe and accepts a keyboard choice', async ({ browser }, info) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto('index.html', { waitUntil: 'load' });
  await expect(page.locator('#gate')).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const severe = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  expect(
    severe.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s) — ${v.help}`),
    `entry gate (${info.project.name}) severe axe violations`
  ).toEqual([]);
  const gate = page.locator('#gate');
  const silence = gate.getByRole('button', { name: /^Enter without/ });
  if (info.project.name === 'desktop') {
    await page.setViewportSize({ width: 568, height: 320 });
    await expect(gate.getByRole('button', { name: /^Enter with\s+sound/ })).toBeInViewport({ ratio: 1 });
    await expect(silence).toBeInViewport({ ratio: 1 });
  }
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(silence).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#gate')).toBeHidden({ timeout: 12_000 });
  expect(await page.evaluate(() => localStorage.getItem('wv-sound'))).toBe('off');
  await context.close();
});

test('index.html provides a complete <noscript> fallback when JavaScript is disabled', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('index.html');
  await expect(page.locator('main.ns-fallback')).toBeVisible();
  await expect(page.locator('main.ns-fallback h1')).toContainText('Wili’s');
  await expect(page.locator('main.ns-fallback a[href="text.html"]').first()).toBeVisible();
  await context.close();
});

test('index.html exposes accessible <main>, <h1>, iframe title and text-version link', async ({ page }) => {
  await page.goto('index.html', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  await expect(page.locator('main#main')).toBeAttached();
  const h1 = page.locator('h1.gx-word');
  await expect(h1).toBeAttached();
  expect(await h1.getAttribute('aria-hidden')).not.toBe('true');
  await expect(page.locator('.wv-foot a[href="text.html"]')).toBeAttached();
  const frameTitle = await page.locator('iframe.nv-page').getAttribute('title');
  expect(frameTitle && frameTitle.trim().length).toBeGreaterThan(0);
});

test('keyboard opens and closes the menu dialog cleanly', async ({ page }) => {
  await page.goto('privacy.html', { waitUntil: 'load' });
  const openBtn = page.locator('#menu-open');
  await openBtn.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu')).toBeHidden();
});

test('prefers-reduced-motion selects light graphics tier', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.addInitScript(() => {
    try { sessionStorage.setItem('wv-entered', '1'); } catch (e) { /* ignore */ }
  });
  await page.goto('index.html', { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const tier = await page.evaluate(() => window.WV_SYS?.getTier());
  expect(tier).toBe('light');
  await expect(page.locator('html')).toHaveClass(/gfx-light/);
  await context.close();
});

test('forced-colors (high contrast) renders key pages without errors', async ({ browser }) => {
  const context = await browser.newContext({ forcedColors: 'active' });
  const page = await context.newPage();
  await page.addInitScript(() => {
    try { sessionStorage.setItem('wv-entered', '1'); sessionStorage.setItem('wv-veil', '1'); } catch (e) { /* ignore */ }
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const file of ['index.html', 'privacy.html', 'sources.html']) {
    await page.goto(file, { waitUntil: 'load' });
    await expect(page.locator('h1').first()).toBeAttached();
  }
  expect(errors).toEqual([]);
  await context.close();
});

test('privacy.html local data controls toggle no-remember mode and clear all wv keys', async ({ page }) => {
  await page.goto('privacy.html', { waitUntil: 'load' });
  await page.evaluate(() => {
    localStorage.setItem('wv-dialogue', JSON.stringify({ first: 'ghost' }));
    localStorage.setItem('wv-programme', JSON.stringify({ s: [0] }));
    localStorage.setItem('wv-found', JSON.stringify(['a']));
    localStorage.setItem('wv-sound', 'on');
    sessionStorage.setItem('wv_tier', 'balanced');
  });

  const toggle = page.locator('#wv-no-remember');
  await toggle.check();
  await expect(page.locator('#wv-privacy-status')).toContainText('Do not remember mode is on');
  const afterToggle = await page.evaluate(() => ({
    noRemember: localStorage.getItem('wv-no-remember'),
    dialogue: localStorage.getItem('wv-dialogue'),
    programme: localStorage.getItem('wv-programme'),
    found: localStorage.getItem('wv-found'),
    sound: localStorage.getItem('wv-sound'),
  }));
  expect(afterToggle).toEqual({
    noRemember: '1',
    dialogue: null,
    programme: null,
    found: null,
    sound: 'on',
  });

  await page.locator('#wv-clear-all').click();
  await expect(page.locator('#wv-privacy-status')).toContainText('Cleared');
  const remaining = await page.evaluate(() => {
    const keys = [];
    for (const s of [localStorage, sessionStorage]) {
      for (let i = 0; i < s.length; i++) {
        const k = s.key(i);
        if (k && (k.startsWith('wv-') || k === 'wv_tier')) keys.push(k);
      }
    }
    return keys;
  });
  expect(remaining).toEqual([]);
});

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
