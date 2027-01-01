// No heading is smaller than the text it introduces, on any page or in the menu.
import { test, expect } from '@playwright/test';
import { sitePages } from '../site.mjs';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('wv-entered', '1');
    sessionStorage.setItem('wv-veil', '1');
    localStorage.setItem('wv-entered', '1');
    localStorage.setItem('wv-sound', 'off');
  });
});

function smallHeadings() {
  const shown = (e) => {
    const r = e.getBoundingClientRect();
    const s = getComputedStyle(e);
    return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none';
  };
  const px = (e) => parseFloat(getComputedStyle(e).fontSize);
  const texts = (root) => {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const list = [];
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent.trim() && n.parentElement) list.push(n);
    return list;
  };
  const HEADS = 'h1,h2,h3,h4,h5,h6';
  const found = [];
  for (const head of document.querySelectorAll(`${HEADS},legend,dt,summary`)) {
    if (!shown(head) || !head.textContent.trim() || head.closest('[aria-hidden=true]')) continue;
    const size = Math.max(...texts(head).map((n) => px(n.parentElement)));
    const scope = head.closest('section,article,nav,li,details,fieldset,dl,aside') || head.parentElement;
    let count = 0;
    for (const n of texts(scope)) {
      const box = n.parentElement;
      if (!(head.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) || head.contains(n)) continue;
      if (!shown(box) || box.closest('script,style,svg,[aria-hidden=true]')) continue;
      const next = box.closest(HEADS);
      const deeper = next && /^H/.test(head.tagName) && next.tagName > head.tagName;
      if ((next && !deeper) || box.closest('legend,dt,summary')) break;
      if (px(box) > size + 0.4) {
        found.push(`“${head.textContent.trim().slice(0, 40)}” ${size}px over “${n.textContent.trim().slice(0, 40)}” ${px(box)}px`);
        break;
      }
      if (deeper || ++count > 14) break;
    }
  }
  return found;
}

for (const file of sitePages()) {
  test(`${file} has no heading smaller than its text`, async ({ page }) => {
    await page.goto(file);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    expect(await page.evaluate(smallHeadings)).toEqual([]);
    const menu = page.locator('button', { hasText: /^Menu$/ }).first();
    if (!(await menu.isVisible().catch(() => false))) return;
    await menu.click();
    await page.locator('#menu, .mn').first().waitFor({ state: 'visible' });
    expect(await page.evaluate(smallHeadings), 'menu').toEqual([]);
  });
}
