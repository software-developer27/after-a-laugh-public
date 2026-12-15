import { defineConfig } from '@playwright/test';

// Browser checks run against the production build (npm run build first).
// Set CHROME_PATH to use an installed Chrome; otherwise run `npx playwright install chromium` once.
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  workers: 1,
  reporter: [['list']],
  outputDir: './e2e-results',
  use: {
    baseURL: 'http://localhost:4173/',
    viewport: { width: 375, height: 667 },
    deviceScaleFactor: 1,
    serviceWorkers: 'allow',
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4173/',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
