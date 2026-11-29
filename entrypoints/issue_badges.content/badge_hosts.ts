import badgesCSS from "./badges.css?inline"

type BadgeHost = {
  id: string
  issueId: string
  anchor: Element
  element: Element
  shadowRoot: ShadowRoot
}

export class BadgeHosts {
  private hosts: BadgeHost[] = []
  private readonly styleSheet = new CSSStyleSheet()

  constructor(
    private readonly anchorSelector: string,
    private readonly issueIdInAnchor: (
      anchor: Element
    ) => string | null | undefined
  ) {
    this.styleSheet.replaceSync(badgesCSS)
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
      this.removeHosts(this.hosts)
    }
  }

  private followAnchors() {
    const anchors = new Set(document.querySelectorAll(this.anchorSelector))

    this.removeHosts(
      this.hosts.filter(
        ({ anchor, element, issueId }) =>
          !anchors.has(anchor) ||
          element.parentElement !== anchor ||
          this.trimmedIssueIdInAnchor(anchor) !== issueId
      )
    )

    for (const { anchor } of this.hosts) anchors.delete(anchor)
    this.addHosts(anchors)
  }

  private removeHosts(removedHosts: BadgeHost[]) {
    if (removedHosts.length === 0) return

    for (const { element } of removedHosts) element.remove()
    this.hosts = this.hosts.filter((host) => !removedHosts.includes(host))
  }

  private addHosts(anchors: Iterable<Element>) {
    const addedHosts = [...anchors].flatMap((anchor) => {
      const issueId = this.trimmedIssueIdInAnchor(anchor)
      return issueId ? [this.hostInAnchor(anchor, issueId)] : []
    })
    if (addedHosts.length === 0) return

    this.hosts = [...this.hosts, ...addedHosts]
  }

  private trimmedIssueIdInAnchor(anchor: Element) {
    return this.issueIdInAnchor(anchor)?.trim()
  }

  private hostInAnchor(anchor: Element, issueId: string): BadgeHost {
    const element = document.createElement("issue-badges")
    const shadowRoot = element.attachShadow({ mode: "open" })
    shadowRoot.adoptedStyleSheets = [this.styleSheet]
    anchor.prepend(element)

    return { id: crypto.randomUUID(), issueId, anchor, element, shadowRoot }
  }
}
