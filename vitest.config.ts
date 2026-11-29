import { playwright } from "@vitest/browser-playwright"
import { defineConfig, type Plugin } from "vitest/config"
import { WxtVitest } from "wxt/testing/vitest-plugin"

// WxtVitest sets up the tests in a virtual module, which Vitest cannot load in a browser.
const setupInBrowser: Plugin = {
  name: "setup-in-browser",
  enforce: "post",
  config({ test }) {
    if (test) test.setupFiles = ["tests/support/setup.ts"]
  }
}

export default defineConfig({
  plugins: [WxtVitest(), setupInBrowser],
  test: {
    restoreMocks: true,
    unstubGlobals: true,
    browser: {
      enabled: true,
      headless: true,
      screenshotFailures: false,
      provider: playwright({ launchOptions: { channel: "chrome" } }),
      instances: [{ browser: "chromium" }]
    }
  }
})
