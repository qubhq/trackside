import { YoutrackRequestError } from "~/utils/youtrack_api/youtrack_request_error"

export class UncategorizedCardsRequestError extends YoutrackRequestError {
  override readonly name = "UncategorizedCardsRequestError"

  constructor(boardId: string, status: number) {
    super(
      `Request for the uncategorized cards of board ${boardId} failed with status ${status}`,
      status
    )
  }
}
