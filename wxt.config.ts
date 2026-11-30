import { defineConfig } from "wxt"

import { reactCompiler } from "./react_compiler.ts"
import { YOUTRACK_CLOUD_PATTERN } from "./src/utils/youtrack_api/youtrack_cloud_pattern.ts"

export default defineConfig({
  srcDir: "src",
  modules: ["@wxt-dev/module-react"],
  imports: false,
  vite: () => ({ plugins: [reactCompiler()] }),
  manifest: {
    name: "Trackside for YouTrack",
    author: { email: "gheo@qubhq.com" },
    permissions: ["storage"],
    host_permissions: [YOUTRACK_CLOUD_PATTERN],
    omnibox: { keyword: "yt" }
  }
})
