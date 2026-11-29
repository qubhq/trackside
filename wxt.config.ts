import { defineConfig } from "wxt"

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  imports: false,
  manifest: {
    name: "Youtrack Brilliant",
    author: { email: "alex@brilliantov.me" },
    permissions: ["storage"],
    host_permissions: ["https://*/*"]
  }
})
