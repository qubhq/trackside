import { YoutrackRequestError } from "~/utils/youtrack_api/youtrack_request_error"

export class SubtasksRequestError extends YoutrackRequestError {
  override readonly name = "SubtasksRequestError"

  constructor(issueId: string, status: number) {
    super(
      `Request for the subtasks of issue ${issueId} failed with status ${status}`,
      status
    )
  }
}
