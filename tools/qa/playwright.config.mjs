// Browser smoke tests: the site served as GitHub Pages serves it, opened in Chromium at a desktop and a phone size.
// Run from tools/qa: npm install, npx playwright install chromium, npm test.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  // CI runners render WebGL in software, so a page takes longer to answer there.
  timeout: process.env.CI ? 150_000 : 45_000,
  expect: { timeout: process.env.CI ? 30_000 : 5_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: process.env.WV_SITE || 'http://127.0.0.1:8790/', trace: 'retain-on-failure' },
  webServer: process.env.WV_SITE ? undefined : { command: 'python3 -m http.server 8790 --bind 127.0.0.1 --directory ../..', url: 'http://127.0.0.1:8790/index.html', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
});

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)
