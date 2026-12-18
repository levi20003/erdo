import { defineConfig, devices } from '@playwright/test'

const PORT = 4300
export const CHROMIUM = process.env.PW_CHROMIUM || undefined

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    // CI runs in the official Playwright image. Elsewhere a preinstalled Chromium can be used instead: PW_CHROMIUM=/path/to/chrome.
    launchOptions: CHROMIUM ? { executablePath: CHROMIUM } : {},
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, grepInvert: /@mobile/ },
    // Small phone: iPhone SE-sized viewport rendered by Chromium (WebKit isn't installed in CI).
    { name: 'mobile', use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true }, grep: /@mobile/ },
  ],
  // Tests run against the production build, service worker included.
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
