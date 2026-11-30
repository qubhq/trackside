import factsCSS from "./facts.css?inline"

type FactHost = {
  id: string
  issueId: string
  anchor: Element
  element: Element
  shadowRoot: ShadowRoot
}

export class FactHosts {
  private hosts: FactHost[] = []
  private readonly styleSheet = new CSSStyleSheet()

  constructor(
    private readonly anchorSelector: string,
    private readonly issueIdInAnchor: (
      anchor: Element
    ) => string | null | undefined,
    private readonly drawing: "badges" | "sentences" = "badges"
  ) {
    this.styleSheet.replaceSync(factsCSS)
  }

  readonly snapshot = () => this.hosts

  readonly subscribe = (onHostsChange: () => void) => {
    const pageObserver = new MutationObserver(() => {
      this.followAnchors()
      onHostsChange()
    })
    pageObserver.observe(document.documentElement, {
      characterData: true,
      childList: true,
      subtree: true
    })
    this.followAnchors()

    return () => {
      pageObserver.disconnect()
      for (const { element } of this.hosts) element.remove()
      this.hosts = []
    }
  }

  private followAnchors() {
    const hostsByAnchor = new Map(this.hosts.map((host) => [host.anchor, host]))
    const anchors = [...document.querySelectorAll(this.anchorSelector)]
    const hosts = anchors.flatMap((anchor) => {
      const issueId = this.issueIdInAnchor(anchor)?.trim()
      if (!issueId) return []

      const host = hostsByAnchor.get(anchor)
      const isCurrent =
        host?.issueId === issueId && host.element.parentElement === anchor
      return [isCurrent ? host : this.hostInAnchor(anchor, issueId)]
    })

    const removedHosts = new Set(this.hosts).difference(new Set(hosts))
    if (removedHosts.size === 0 && hosts.length === this.hosts.length) return

    for (const { element } of removedHosts) element.remove()
    this.hosts = hosts
  }

  private hostInAnchor(anchor: Element, issueId: string): FactHost {
    const element = document.createElement("issue-facts")
    const shadowRoot = element.attachShadow({ mode: "open" })
    shadowRoot.adoptedStyleSheets = [this.styleSheet]
    element.dataset.drawing = this.drawing
    if (this.drawing === "badges") anchor.prepend(element)
    else anchor.append(element)

    return { id: crypto.randomUUID(), issueId, anchor, element, shadowRoot }
  }
}
