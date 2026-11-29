import { playwright } from "@vitest/browser-playwright"
import { defineConfig, type Plugin } from "vitest/config"
import { WxtVitest } from "wxt/testing/vitest-plugin"

// WxtVitest sets up the fake extension APIs in a virtual module, which Vitest cannot load in a browser.
const fakeExtensionAPIsInBrowser: Plugin = {
  name: "fake-extension-apis-in-browser",
  enforce: "post",
  config({ test }) {
    if (test) test.setupFiles = ["tests/support/fake_extension_apis.ts"]
  }
}

export default defineConfig({
  plugins: [WxtVitest(), fakeExtensionAPIsInBrowser],
  test: {
    browser: {
      enabled: true,
      headless: true,
      screenshotFailures: false,
      provider: playwright({ launchOptions: { channel: "chrome" } }),
      instances: [{ browser: "chromium" }]
    }
  }
})
