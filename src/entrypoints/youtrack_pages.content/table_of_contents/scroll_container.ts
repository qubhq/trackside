const SCROLLING = /auto|scroll|overlay/

export class ScrollContainer {
  private constructor(private readonly element: Element) {}

  static of(element: Element) {
    let ancestor = element.parentElement
    while (ancestor && !SCROLLING.test(getComputedStyle(ancestor).overflowY)) {
      ancestor = ancestor.parentElement
    }

    return new ScrollContainer(ancestor ?? document.documentElement)
  }

  private get top() {
    return this.element === document.documentElement
      ? 0
      : this.element.getBoundingClientRect().top
  }

  distanceToScrollMargin(element: Element) {
    const scrollMarginTop = parseFloat(
      getComputedStyle(element).scrollMarginTop
    )

    return element.getBoundingClientRect().top - this.top - scrollMarginTop
  }

  scrollTo(element: Element) {
    this.element.scrollBy({ top: this.distanceToScrollMargin(element) })
  }

  scrollToTop() {
    this.element.scrollTo({ top: 0 })
  }
}
