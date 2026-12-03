import { YoutrackRequestError } from "~/utils/youtrack_api/youtrack_request_error"

export class IssueRequestError extends YoutrackRequestError {
  override readonly name = "IssueRequestError"

  constructor(issueId: string, status: number) {
    super(`Request for issue ${issueId} failed with status ${status}`, status)
  }
}
