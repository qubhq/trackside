import { fileURLToPath } from "node:url"
import { build } from "vite"

import { reactCompiler } from "../react_compiler.ts"
import { ringUIRules } from "../ring_ui_rules.ts"

const ENTRY = fileURLToPath(new URL("badges.tsx", import.meta.url))
const SOURCE = fileURLToPath(new URL("../src", import.meta.url))

export async function badgesScript() {
  const outputs = await build({
    configFile: false,
    logLevel: "warn",
    plugins: [reactCompiler(), ringUIRules()],
    resolve: { alias: { "~": SOURCE } },
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    oxc: { jsx: { development: false } },
    build: {
      write: false,
      lib: { entry: ENTRY, formats: ["iife"], name: "badges" }
    }
  })
  const [output] = [outputs].flat()
  if (!output || !("output" in output)) {
    throw new Error("The badges were not built")
  }

  return output.output[0].code
}
