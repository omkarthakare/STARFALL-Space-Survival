import { defineConfig, devices } from '@playwright/test';

const prodUrl = process.env.PLAYWRIGHT_BASE_URL;

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45_000,
  use: {
    baseURL: prodUrl || 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
    launchOptions: {
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'],
    },
  },
  ...(prodUrl
    ? {}
    : {
        webServer: {
          command: 'npm run preview -- --port 4173 --host 127.0.0.1',
          port: 4173,
          reuseExistingServer: true,
          timeout: 60_000,
        },
      }),
  projects: [
    {
      name: 'chromium-desktop',
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    },
    {
      name: 'mobile-viewport',
      use: { ...devices['Pixel 5'], channel: 'chrome' },
    },
  ],
});
