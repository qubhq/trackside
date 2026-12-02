export class SubtasksResponseError extends Error {
  override readonly name = "SubtasksResponseError"

  constructor(issueId: string, cause: unknown) {
    super(
      `The response for the subtasks of issue ${issueId} could not be read`,
      {
        cause
      }
    )
  }
}
