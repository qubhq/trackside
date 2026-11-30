import { playwright } from "@vitest/browser-playwright"
import { defineConfig, type Plugin } from "vitest/config"
import { WxtVitest } from "wxt/testing/vitest-plugin"

import { reactCompiler } from "./react_compiler.ts"
import { ringUIRules } from "./ring_ui_rules.ts"

// WxtVitest sets up the tests in a virtual module, which Vitest cannot load in a browser.
const setupInBrowser: Plugin = {
  name: "setup-in-browser",
  enforce: "post",
  config({ test }) {
    if (test) test.setupFiles = ["tests/support/setup.ts"]
  }
}

export default defineConfig({
  plugins: [reactCompiler(), ringUIRules(), WxtVitest(), setupInBrowser],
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
