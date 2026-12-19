import { defineConfig, devices } from "@playwright/test";

// End-to-end tests: a real browser (sized like a phone) against a production build of the app.
// Needs Postgres running (`docker compose up -d db`) and the variables in .env.
//   npx playwright install chromium   (once)
//   npm run test:e2e
const PORT = 3100; // not 3000, so it doesn't collide with `npm run dev`
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  projects: [{ name: "phone", use: { ...devices["Pixel 7"] } }],
  webServer: {
    command: `npm run build && npm run start -- --port ${PORT}`,
    url: `${baseURL}/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: { BETTER_AUTH_URL: baseURL },
  },
});
