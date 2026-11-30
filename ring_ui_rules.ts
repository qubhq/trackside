import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { parse, type Rule } from "postcss"
import type { Plugin } from "vite"

const STYLE_SHEET = "@jetbrains/ring-ui-built/components/style.css"
const RING_UI_AT_RULE = /@ring-ui\s+([^;]+);/g

export function ringUIRules(): Plugin {
  return {
    name: "ring-ui-rules",
    enforce: "pre",
    transform: {
      filter: { id: /\.css($|\?)/, code: "@ring-ui" },
      handler(code) {
        const styleSheet = new RingUIStyleSheet()

        return code.replace(RING_UI_AT_RULE, (_, components: string) =>
          styleSheet.rulesOfComponents(components.split(/,\s*/)).join("\n")
        )
      }
    }
  }
}

class RingUIStyleSheet {
  private readonly rules: Rule[]

  constructor() {
    const path = fileURLToPath(import.meta.resolve(STYLE_SHEET))
    const { nodes } = parse(readFileSync(path, "utf8"))

    this.rules = nodes.filter((node) => node.type === "rule")
  }

  rulesOfComponents(components: string[]) {
    const componentRules = new Set(
      components.flatMap((component) => this.rulesOfComponent(component))
    )

    return this.rules.filter((rule) => componentRules.has(rule))
  }

  private rulesOfComponent(component: string) {
    const componentClass = new RegExp(`\\.ring-${component}-\\w+(?![\\w-])`)
    const rules = this.rules.filter(({ selector }) =>
      componentClass.test(selector)
    )
    if (rules.length === 0) {
      throw new Error(`Ring UI has no component "${component}"`)
    }

    return rules
  }
}
