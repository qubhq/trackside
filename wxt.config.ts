import { defineConfig } from "wxt"

import { reactCompiler } from "./react_compiler.ts"

export default defineConfig({
  srcDir: "src",
  modules: ["@wxt-dev/module-react"],
  imports: false,
  vite: () => ({ plugins: [reactCompiler()] }),
  manifest: {
    name: "Youtrack Brilliant",
    author: { email: "gheo@qubhq.com" },
    permissions: ["storage"]
  }
})
