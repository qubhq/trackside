export class UncategorizedCardsRequestError extends Error {
  override readonly name = "UncategorizedCardsRequestError"

  constructor(boardId: string, status: number) {
    super(
      `Request for the uncategorized cards of board ${boardId} failed with status ${status}`
    )
  }
}
