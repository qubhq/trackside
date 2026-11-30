import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    include: ["page_check/*.check.ts"],
    testTimeout: 120_000,
    hookTimeout: 60_000
  }
})
