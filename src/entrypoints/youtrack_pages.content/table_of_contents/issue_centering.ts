export class IssueCentering {
  private readonly marginOfYoutrack: string

  constructor(
    private readonly issue: HTMLElement,
    private readonly list: Element
  ) {
    this.marginOfYoutrack = issue.style.marginInlineStart
  }

  follow(onRoomChange: (hasRoom: boolean) => void) {
    const center = () => onRoomChange(this.center())
    const layoutObserver = new ResizeObserver(center)
    layoutObserver.observe(this.issue)
    if (this.issue.parentElement) {
      layoutObserver.observe(this.issue.parentElement)
    }
    center()

    return () => {
      layoutObserver.disconnect()
      this.issue.style.marginInlineStart = this.marginOfYoutrack
    }
  }

  private center() {
    this.issue.style.marginInlineStart = this.marginOfYoutrack
    const { marginInlineStart, marginInlineEnd } = getComputedStyle(this.issue)
    const freeSpace =
      parseFloat(marginInlineStart) + parseFloat(marginInlineEnd)
    const overhang =
      this.issue.getBoundingClientRect().left -
      this.list.getBoundingClientRect().left
    const hasRoom = freeSpace >= overhang
    if (hasRoom) {
      this.issue.style.marginInlineStart = `${(freeSpace + overhang) / 2}px`
    }

    return hasRoom
  }
}
