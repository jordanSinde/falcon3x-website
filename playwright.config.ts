import { defineConfig } from "@playwright/test";

const origin = "http://127.0.0.1:4328";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  workers: 3,
  reporter: "list",
  use: { baseURL: origin, trace: "retain-on-failure" },
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        channel: process.env.FALCON_CHROMIUM_CHANNEL,
        extraHTTPHeaders: { "x-real-ip": "192.0.2.10" },
      },
    },
    {
      name: "firefox",
      use: {
        browserName: "firefox",
        extraHTTPHeaders: { "x-real-ip": "192.0.2.11" },
      },
    },
    {
      name: "webkit",
      use: {
        browserName: "webkit",
        extraHTTPHeaders: { "x-real-ip": "192.0.2.12" },
      },
    },
  ],
  webServer: {
    command:
      "npm run build && node --import ./tests/providers.mjs dist/server/entry.mjs",
    url: origin,
    timeout: 90000,
    env: {
      SITE_URL: origin,
      PUBLIC_TURNSTILE_SITE_KEY: "test-sitekey",
      SITE_INDEXABLE: "false",
      PUBLIC_ANALYTICS_ID: "",
      HOST: "127.0.0.1",
      PORT: "4328",
      TURNSTILE_SECRET_KEY: "test-secret",
      RESEND_API_KEY: "test-api-key",
      CONTACT_FROM_EMAIL: "Falcon3X <sender@falcon3x.test>",
      CONTACT_TO_EMAIL: "contact@falcon3x.test",
      CONTACT_SEND_RECEIPT: "false",
      CONTACT_TRUST_PROXY: "true",
    },
  },
});
