const SWIMLANE =
  "[data-test=yt-agile-board-swimlane], [data-test=yt-agile-board-swimlane__orphan]"
const TITLE = ".yt-agile-table__row-title__summary__text"
const ARROW = `${TITLE} > rg-icon`
const ACTION_IN_TITLE = "a, button, .yt-primary-icon-action, .ring-popup-popup"
const RESOLVED_ISSUE_ID =
  "[data-test=yt-agile-board-swimlane__issue-id].yt-issue-id_resolved"
const CARD_COUNT = ".yt-agile-table__row-title__tasks-count"
const COLLAPSED_CELL = ".yt-collapsed-swimlane"
const FOCUSED_CARD = ".yt-agile-card_focused"
const HIDDEN = ".ng-hide"

export class Swimlane {
  private constructor(readonly element: Element) {}

  static get onPage() {
    return [...document.querySelectorAll(SWIMLANE)]
      .filter((element) => element.querySelector(ARROW))
      .map((element) => new Swimlane(element))
  }

  static ofTitle(event: Event) {
    const path = event.composedPath().filter((node) => node instanceof Element)
    if (path.some((node) => node.matches(ACTION_IN_TITLE))) return null

    const title = path.find((node) => node.matches(TITLE))
    const element = title?.closest(SWIMLANE)

    return element ? new Swimlane(element) : null
  }

  static ofFocusedCard(target: Node) {
    if (!(target instanceof Element) || !target.matches(FOCUSED_CARD)) {
      return null
    }
    const element = target.closest(SWIMLANE)

    return element ? new Swimlane(element) : null
  }

  get isShown() {
    return this.element.closest(HIDDEN) === null
  }

  get isResolved() {
    return this.element.querySelector(RESOLVED_ISSUE_ID) !== null
  }

  get isEmpty() {
    return this.element.querySelector(CARD_COUNT)?.childElementCount === 0
  }

  get isCollapsedInYoutrack() {
    return this.element.querySelector(COLLAPSED_CELL) !== null
  }

  get isCollapsed() {
    return this.element.hasAttribute("data-trackside-collapsed")
  }

  set isCollapsed(isCollapsed: boolean) {
    this.element.toggleAttribute("data-trackside-collapsed", isCollapsed)
  }
}
