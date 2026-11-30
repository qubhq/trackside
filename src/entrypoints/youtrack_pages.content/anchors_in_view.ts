const MARGIN = "50%"

export class AnchorsInView {
  private readonly inView = new Set<Element>()

  private readonly viewObserver = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) this.inView.add(target)
        else this.inView.delete(target)
      }
      this.onChange()
    },
    { rootMargin: MARGIN }
  )

  constructor(private readonly onChange: () => void) {}

  anchorsInView(anchors: Element[]) {
    for (const anchor of anchors) this.viewObserver.observe(anchor)

    return anchors.filter((anchor) => this.inView.has(anchor))
  }

  disconnect() {
    this.viewObserver.disconnect()
  }
}
