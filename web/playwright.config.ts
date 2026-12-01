import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  use: {
    locale: "en-US",
    timezoneId: "UTC",
    baseURL: "http://127.0.0.1:5189",
    launchOptions: { executablePath: process.env["CHROME"] },
  },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 5189 --strictPort",
    url: "http://127.0.0.1:5189/wicket/",
    reuseExistingServer: false,
  },
});
