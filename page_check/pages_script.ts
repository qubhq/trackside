import { fileURLToPath } from "node:url"
import { build } from "vite"

import { reactCompiler } from "../react_compiler.ts"
import { ringUIRules } from "../ring_ui_rules.ts"

const ENTRY = fileURLToPath(new URL("pages.tsx", import.meta.url))
const SOURCE = fileURLToPath(new URL("../src", import.meta.url))

export async function pagesScript() {
  const outputs = await build({
    configFile: false,
    logLevel: "warn",
    plugins: [reactCompiler(), ringUIRules()],
    resolve: { alias: { "~": SOURCE } },
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    oxc: { jsx: { development: false } },
    build: {
      write: false,
      lib: { entry: ENTRY, formats: ["iife"], name: "pages" }
    }
  })
  const [output] = [outputs].flat()
  if (!output || !("output" in output)) {
    throw new Error("The pages script was not built")
  }

  return output.output[0].code
}
