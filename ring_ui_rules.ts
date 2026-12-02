import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { type AtRule, type ChildNode, parse, type Rule } from "postcss"
import type { Plugin } from "vite"

const STYLE_SHEET = "@jetbrains/ring-ui-built/components/style.css"
const POPUP = "popup"
const ANIMATION = /^animation(-name)?$/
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
  private readonly nodes: ChildNode[]

  constructor() {
    const path = fileURLToPath(import.meta.resolve(STYLE_SHEET))

    this.nodes = parse(readFileSync(path, "utf8")).nodes
  }

  rulesOfComponents(components: string[]) {
    const componentClasses = components.map((component) =>
      this.classOfComponent(component)
    )

    const rules = this.nodes.flatMap((node) => {
      const nodeOfComponents = this.nodeWithClasses(node, componentClasses)
      return nodeOfComponents ? [nodeOfComponents] : []
    })
    // Ring UI's popup names its position tries in its style attribute.
    const positionTries = components.includes(POPUP)
      ? this.atRulesNamed("position-try")
      : []

    return [...rules, ...this.keyframesOfRules(rules), ...positionTries]
  }

  private keyframesOfRules(rules: (Rule | AtRule)[]) {
    const animations = new Set<string>()
    for (const rule of rules) {
      rule.walkDecls(ANIMATION, ({ value }) => {
        for (const word of value.split(/[\s,]+/)) animations.add(word)
      })
    }

    return this.atRulesNamed("keyframes").filter(({ params }) =>
      animations.has(params)
    )
  }

  private atRulesNamed(name: string) {
    return this.nodes.filter(
      (node): node is AtRule => node.type === "atrule" && node.name === name
    )
  }

  private classOfComponent(component: string) {
    const componentClass = new RegExp(`\\.ring-${component}-\\w+(?![\\w-])`)
    const isKnown = this.nodes.some((node) =>
      this.nodeWithClasses(node, [componentClass])
    )
    if (!isKnown) throw new Error(`Ring UI has no component "${component}"`)

    return componentClass
  }

  private nodeWithClasses(node: ChildNode, classes: RegExp[]) {
    if (node.type === "rule") return this.ruleWithClasses(node, classes)
    if (node.type === "atrule" && node.name === "media") {
      return this.mediaWithClasses(node, classes)
    }

    return null
  }

  private ruleWithClasses(rule: Rule, classes: RegExp[]) {
    return classes.some((name) => name.test(rule.selector)) ? rule : null
  }

  private mediaWithClasses(media: AtRule, classes: RegExp[]) {
    const rulesOfClasses = media.clone()
    rulesOfClasses.each((node) => {
      if (!this.nodeWithClasses(node, classes)) node.remove()
    })

    return rulesOfClasses.nodes?.length ? rulesOfClasses : null
  }
}
