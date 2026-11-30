export class StateHistoryResponseError extends Error {
  override readonly name = "StateHistoryResponseError"

  constructor(issueId: string, cause: unknown) {
    super(`The response for the states of issue ${issueId} could not be read`, {
      cause
    })
  }
}
