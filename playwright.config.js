const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: 'test',
  testMatch: 'e2e.spec.js',
  timeout: 60000,
  use: { baseURL: 'http://127.0.0.1:43123' },
  webServer: {
    command: 'python3 -m http.server 43123 --bind 127.0.0.1 --directory app',
    port: 43123,
    reuseExistingServer: true,
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', viewport: { width: 1280, height: 800 }, locale: 'pt-BR' } },
    {
      name: 'iphone',
      use: {
        browserName: 'webkit',
        viewport: { width: 440, height: 956 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
        locale: 'pt-BR',
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
      },
    },
  ],
});
