import { YoutrackRequestError } from "~/utils/youtrack_api/youtrack_request_error"

export class StateHistoryRequestError extends YoutrackRequestError {
  override readonly name = "StateHistoryRequestError"

  constructor(issueId: string, status: number) {
    super(
      `Request for the states of issue ${issueId} failed with status ${status}`,
      status
    )
  }
}
