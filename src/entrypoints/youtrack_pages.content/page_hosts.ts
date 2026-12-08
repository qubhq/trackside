import shortcuts from "@jetbrains/ring-ui-built/components/shortcuts/core"

import { AnchorsInView } from "./anchors_in_view"
import pageHostsCSS from "./page_hosts.css?inline"
import { PageStyleSheet } from "./page_style_sheet"

const POSITIONS = {
  swimlane: "beforeend",
  card: "beforeend",
  linked_issue: "beforeend",
  issue: "beforeend",
  uncategorized_title: "afterend",
  uncategorized_card: "beforebegin",
  issue_margin: "afterbegin",
  issue_toolbar: "afterend"
} as const

const POSITIONS_IN_ANCHOR = new Set(["afterbegin", "beforeend"])

const KEY_EVENTS = ["keydown", "keypress", "keyup"]

type Place = keyof typeof POSITIONS

type PageHostsOptions = {
  elementName: string
  place: Place
  anchorSelector: string
  subjectOfAnchor: (anchor: Element) => string | null | undefined
  onlyInView?: boolean
  pageCSS?: string
}

export type PageHost = {
  id: string
  subject: string
  anchor: Element
  element: Element
  shadowRoot: ShadowRoot
}

export class PageHosts {
  private hosts: PageHost[] = []
  private anchorsInView: AnchorsInView | null = null
  private readonly styleSheet = new CSSStyleSheet()
  private readonly pageStyleSheet: PageStyleSheet | null

  constructor(private readonly options: PageHostsOptions) {
    this.styleSheet.replaceSync(pageHostsCSS)
    this.pageStyleSheet = options.pageCSS
      ? new PageStyleSheet(options.pageCSS)
      : null
  }

  readonly snapshot = () => this.hosts

  readonly subscribe = (onHostsChange: () => void) => {
    const followPage = () => {
      this.followAnchors()
      onHostsChange()
    }
    const pageObserver = new MutationObserver(followPage)
    pageObserver.observe(document.documentElement, {
      characterData: true,
      childList: true,
      subtree: true
    })
    if (this.options.onlyInView) {
      this.anchorsInView = new AnchorsInView(followPage)
    }
    const removePageStyleSheet = this.pageStyleSheet?.apply()
    this.followAnchors()

    return () => {
      removePageStyleSheet?.()
      pageObserver.disconnect()
      this.anchorsInView?.disconnect()
      for (const { element } of this.hosts) element.remove()
      this.hosts = []
    }
  }

  private followAnchors() {
    const { anchorSelector, subjectOfAnchor } = this.options
    const hostsByAnchor = new Map(this.hosts.map((host) => [host.anchor, host]))
    const anchors = [...document.querySelectorAll(anchorSelector)]
    const hostedAnchors = this.anchorsInView?.anchorsInView(anchors) ?? anchors
    const hosts = hostedAnchors.flatMap((anchor) => {
      const subject = subjectOfAnchor(anchor)?.trim()
      if (!subject) return []

      const host = hostsByAnchor.get(anchor)
      const isCurrent = host?.subject === subject && this.isInPlace(host)
      return [isCurrent ? host : this.hostOfAnchor(anchor, subject)]
    })

    const removedHosts = new Set(this.hosts).difference(new Set(hosts))
    if (removedHosts.size === 0 && hosts.length === this.hosts.length) return

    for (const { element } of removedHosts) element.remove()
    this.hosts = hosts
  }

  private isInPlace({ anchor, element }: PageHost) {
    const isInAnchor = POSITIONS_IN_ANCHOR.has(POSITIONS[this.options.place])

    return (
      element.parentElement === (isInAnchor ? anchor : anchor.parentElement)
    )
  }

  private hostOfAnchor(anchor: Element, subject: string): PageHost {
    const { elementName, place } = this.options
    const element = document.createElement(elementName)
    const shadowRoot = element.attachShadow({ mode: "open" })
    shadowRoot.adoptedStyleSheets = [this.styleSheet]
    for (const type of KEY_EVENTS) shadowRoot.addEventListener(type, keepKey)
    element.dataset.place = place
    anchor.insertAdjacentElement(POSITIONS[place], element)

    return { id: crypto.randomUUID(), subject, anchor, element, shadowRoot }
  }
}

// Ring UI hears keys on the document element.
function keepKey(event: Event) {
  event.stopPropagation()
  shortcuts.combokeys.eventHandler(event)
}
