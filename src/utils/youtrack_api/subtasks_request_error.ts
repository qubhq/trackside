export class SubtasksRequestError extends Error {
  override readonly name = "SubtasksRequestError"

  constructor(issueId: string, status: number) {
    super(
      `Request for the subtasks of issue ${issueId} failed with status ${status}`
    )
  }
}
