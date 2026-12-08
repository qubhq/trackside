import { Heading } from "./heading"

const SUMMARY = "[data-test=ticket-summary]"
const DESCRIPTION_HEADINGS =
  "[data-test=ticket-body] :is(h1, h2, h3, h4, h5, h6)[id]"

export class IssueHeadings {
  private constructor(
    readonly summary: string,
    readonly description: readonly Heading[]
  ) {}

  static of(view: Element) {
    const summary = view.querySelector(SUMMARY)?.textContent.trim() ?? ""
    const elements = [
      ...view.querySelectorAll<HTMLElement>(DESCRIPTION_HEADINGS)
    ].map((element) => ({ element, rank: Number(element.tagName.slice(1)) }))
    const topRank = Math.min(...elements.map(({ rank }) => rank))

    return new IssueHeadings(
      summary,
      elements.map(({ element, rank }) => new Heading(element, rank - topRank))
    )
  }

  scrollToSummary() {
    this.description[0]?.scrollContainer.scrollToTop()
  }

  equals(other: IssueHeadings) {
    return (
      this.summary === other.summary &&
      this.description.length === other.description.length &&
      this.description.every((heading, index) => {
        const otherHeading = other.description[index]
        return otherHeading !== undefined && heading.equals(otherHeading)
      })
    )
  }
}
