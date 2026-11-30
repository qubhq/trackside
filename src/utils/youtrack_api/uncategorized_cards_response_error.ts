export class UncategorizedCardsResponseError extends Error {
  override readonly name = "UncategorizedCardsResponseError"

  constructor(boardId: string, cause: unknown) {
    super(
      `The response for the uncategorized cards of board ${boardId} could not be read`,
      { cause }
    )
  }
}
