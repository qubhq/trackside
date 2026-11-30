import collapsedSwimlanesCSS from "./collapsed_swimlanes.css?inline"
import { Swimlane } from "./swimlane"

type CollapsedKinds = {
  all: boolean
  resolved: boolean
  empty: boolean
}

export class CollapsedSwimlanes {
  private readonly expandedByUser = new WeakSet<Element>()
  private readonly styleSheet = new CSSStyleSheet()

  constructor(private readonly kinds: CollapsedKinds) {
    this.styleSheet.replaceSync(collapsedSwimlanesCSS)
  }

  follow() {
    const pageObserver = new MutationObserver((changes) => {
      this.expandWhereCardIsFocused(changes)
      this.collapse()
    })
    pageObserver.observe(document.documentElement, {
      attributeFilter: ["class"],
      childList: true,
      subtree: true
    })
    document.addEventListener("click", this.onClick, { capture: true })
    document.adoptedStyleSheets.push(this.styleSheet)
    this.collapse()

    return () => {
      pageObserver.disconnect()
      document.removeEventListener("click", this.onClick, { capture: true })
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
        (styleSheet) => styleSheet !== this.styleSheet
      )
      for (const swimlane of Swimlane.onPage) swimlane.isCollapsed = false
    }
  }

  private readonly onClick = (event: MouseEvent) => {
    const swimlane = Swimlane.ofTitle(event)
    if (!swimlane || !this.isOfKinds(swimlane)) return

    if (swimlane.isCollapsedInYoutrack) {
      this.expandedByUser.add(swimlane.element)
      return
    }

    event.stopPropagation()
    if (swimlane.isCollapsed) this.expandedByUser.add(swimlane.element)
    else this.expandedByUser.delete(swimlane.element)
    this.collapse()
  }

  private expandWhereCardIsFocused(changes: MutationRecord[]) {
    for (const { target } of changes) {
      const swimlane = Swimlane.ofFocusedCard(target)
      if (swimlane?.isCollapsed) this.expandedByUser.add(swimlane.element)
    }
  }

  private collapse() {
    let hasCollapsed = false
    for (const swimlane of Swimlane.onPage) {
      const wasCollapsed = swimlane.isCollapsed
      swimlane.isCollapsed =
        this.isOfKinds(swimlane) &&
        !swimlane.isCollapsedInYoutrack &&
        !this.expandedByUser.has(swimlane.element)
      hasCollapsed ||= swimlane.isCollapsed && !wasCollapsed
    }

    if (hasCollapsed) this.loadSwimlanesThatCameIntoView()
  }

  private isOfKinds({ isResolved, isEmpty }: Swimlane) {
    const { all, resolved, empty } = this.kinds

    return all || (resolved && isResolved) || (empty && isEmpty)
  }

  // YouTrack loads further swimlanes on a scroll event of the window.
  private loadSwimlanesThatCameIntoView() {
    window.dispatchEvent(new Event("scroll"))
  }
}
