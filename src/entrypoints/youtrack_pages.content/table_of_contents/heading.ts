import { ScrollContainer } from "./scroll_container"

const SUBPIXEL = 1

export class Heading {
  readonly text: string
  private scrollContainerOfHeading: ScrollContainer | undefined

  constructor(
    readonly element: HTMLElement,
    readonly level: number
  ) {
    this.text = [...element.childNodes]
      .filter((node) => this.isOfText(node))
      .map(({ textContent }) => textContent)
      .join("")
      .trim()
  }

  get id() {
    return this.element.id
  }

  get scrollContainer() {
    this.scrollContainerOfHeading ??= ScrollContainer.of(this.element)

    return this.scrollContainerOfHeading
  }

  isReached() {
    return (
      this.element.checkVisibility() &&
      this.scrollContainer.distanceToScrollMargin(this.element) <= SUBPIXEL
    )
  }

  open() {
    let details = this.element.closest("details")
    while (details) {
      details.open = true
      details = details.parentElement?.closest("details") ?? null
    }
    this.scrollContainer.scrollTo(this.element)
    this.element.focus({ preventScroll: true })
  }

  equals(other: Heading) {
    return (
      this.element === other.element &&
      this.level === other.level &&
      this.text === other.text
    )
  }

  private isOfText(node: ChildNode) {
    if (node instanceof Text) return true
    if (node instanceof HTMLAnchorElement) return node.hash !== `#${this.id}`

    return node instanceof Element
  }
}
