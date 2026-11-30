const CARD = "[data-test=yt-agile-board-card]"
const ISSUE_ID = "[data-test=yt-agile-board-card__id]"
const RESOLVED = ".yt-issue-id_resolved"

export class BoardCard {
  static readonly SUMMARY =
    ".yt-agile-card:not(.yt-agile-card_small) .yt-agile-card__summary"

  static unresolvedIssueId(elementInCard: Element) {
    const issueId = elementInCard.closest(CARD)?.querySelector(ISSUE_ID)

    return issueId?.matches(RESOLVED) ? null : issueId?.textContent
  }
}
