// Every link in a contents list stays on one line whenever its column has room for it.
// WV_SITE=https://wilis-veil.sinaida.eu/ npx playwright test contents.spec.mjs checks the published site.
import { test, expect } from '@playwright/test';
import { read, sitePages } from '../site.mjs';

const PAGES = sitePages().filter((p) => read(p).includes('class="b101-toc"'));
const live = !!process.env.WV_SITE;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('wv-entered', '1');
    sessionStorage.setItem('wv-veil', '1');
    localStorage.setItem('wv-sound', 'off');
  });
});

for (const file of PAGES) {
  test(`${file} keeps its contents links on whole lines`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'The widths are set here.');
    for (const [width, height] of [[1920, 1080], [1440, 900], [820, 1180], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.goto(file);
      await page.locator('.b101-toc a').first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      const squeezed = await page.locator('.b101-toc a').evaluateAll((links) => links.flatMap((a) => {
        const range = document.createRange();
        range.selectNodeContents(a.querySelector('.toc-t') || a);
        const size = parseFloat(getComputedStyle(a).fontSize);
        const tops = [...range.getClientRects()].filter((r) => r.width > 1).map((r) => r.top).sort((x, y) => x - y);
        const lines = tops.filter((top, i) => !i || top - tops[i - 1] > size / 2).length;
        const ruler = document.createElement('span');
        ruler.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
        ruler.textContent = a.textContent;
        a.parentElement.append(ruler);
        const room = a.parentElement.clientWidth - (a.querySelector('.toc-n') ? 3 * size : 0);
        const fits = ruler.offsetWidth * 1.05 < room;
        ruler.remove();
        return fits && lines > 1 ? [`${a.textContent.trim()}: ${lines} lines`] : [];
      }));
      expect(squeezed, `${file} at ${width}`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${file} at ${width}`).toBeLessThanOrEqual(0);
    }
  });
}

test('the retired evening page and its cards are gone', async ({ request }) => {
  for (const path of ['evening.html', 'css/evening.css', 'assets/cards/evening-cards.pdf', ...(live ? ['evening'] : [])]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
  for (const file of sitePages().filter((p) => p !== '404.html')) {
    expect(await (await request.get(file)).text(), file).not.toContain('evening.html');
  }
});
