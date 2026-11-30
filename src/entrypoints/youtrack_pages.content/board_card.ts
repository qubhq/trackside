const CARD = "[data-test=yt-agile-board-card]"
const ISSUE_ID = "[data-test=yt-agile-board-card__id]"
const RESOLVED = ".yt-issue-id_resolved"

export class BoardCard {
  static readonly SUMMARY =
    ".yt-agile-card:not(.yt-agile-card_small) .yt-agile-card__summary"
  static readonly FOOTER =
    ".yt-agile-card:not(.yt-agile-card_small) .yt-agile-card__footer"

  static issueId(elementInCard: Element) {
    return this.issueIdElement(elementInCard)?.textContent ?? null
  }

  static unresolvedIssueId(elementInCard: Element) {
    const element = this.issueIdElement(elementInCard)

    return element?.matches(RESOLVED) ? null : (element?.textContent ?? null)
  }

  private static issueIdElement(elementInCard: Element) {
    return elementInCard.closest(CARD)?.querySelector(ISSUE_ID)
  }
}
