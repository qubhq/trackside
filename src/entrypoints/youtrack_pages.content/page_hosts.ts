import pageHostsCSS from "./page_hosts.css?inline"

const POSITIONS = {
  swimlane: "afterbegin",
  linked_issue: "afterbegin",
  issue: "beforeend"
} as const

type Place = keyof typeof POSITIONS

type PageHostsOptions = {
  elementName: string
  place: Place
  anchorSelector: string
  subjectOfAnchor: (anchor: Element) => string | null | undefined
}

type PageHost = {
  id: string
  subject: string
  anchor: Element
  element: Element
  shadowRoot: ShadowRoot
}

export class PageHosts {
  private hosts: PageHost[] = []
  private readonly styleSheet = new CSSStyleSheet()

  constructor(private readonly options: PageHostsOptions) {
    this.styleSheet.replaceSync(pageHostsCSS)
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
    const { anchorSelector, subjectOfAnchor } = this.options
    const hostsByAnchor = new Map(this.hosts.map((host) => [host.anchor, host]))
    const anchors = [...document.querySelectorAll(anchorSelector)]
    const hosts = anchors.flatMap((anchor) => {
      const subject = subjectOfAnchor(anchor)?.trim()
      if (!subject) return []

      const host = hostsByAnchor.get(anchor)
      const isCurrent =
        host?.subject === subject && host.element.parentElement === anchor
      return [isCurrent ? host : this.hostOfAnchor(anchor, subject)]
    })

    const removedHosts = new Set(this.hosts).difference(new Set(hosts))
    if (removedHosts.size === 0 && hosts.length === this.hosts.length) return

    for (const { element } of removedHosts) element.remove()
    this.hosts = hosts
  }

  private hostOfAnchor(anchor: Element, subject: string): PageHost {
    const { elementName, place } = this.options
    const element = document.createElement(elementName)
    const shadowRoot = element.attachShadow({ mode: "open" })
    shadowRoot.adoptedStyleSheets = [this.styleSheet]
    element.dataset.place = place
    anchor.insertAdjacentElement(POSITIONS[place], element)

    return { id: crypto.randomUUID(), subject, anchor, element, shadowRoot }
  }
}
