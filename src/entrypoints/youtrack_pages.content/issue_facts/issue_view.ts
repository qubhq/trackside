import { IssueAddress } from "./issue_address"

const REPORTER = "[data-test=reporter-info]"

export class IssueView {
  static readonly INFO_LINE = `:has(> ${REPORTER})`

  static issueId(elementInView: Element) {
    return (
      this.issueIdInInfoLine(elementInView) ??
      IssueAddress.issueId(location.href)
    )
  }

  private static issueIdInInfoLine(elementInView: Element) {
    const links = this.infoLine(elementInView)?.querySelectorAll("a") ?? []

    return [...links]
      .filter(({ href }) => URL.canParse(href))
      .map(({ href }) => IssueAddress.issueId(href))
      .find((issueId) => issueId !== null)
  }

  private static infoLine(elementInView: Element) {
    let ancestor: Element | null = elementInView
    let reporter: Element | null = null
    while (ancestor && !reporter) {
      reporter = ancestor.querySelector(REPORTER)
      ancestor = ancestor.parentElement
    }

    return reporter?.parentElement
  }
}
