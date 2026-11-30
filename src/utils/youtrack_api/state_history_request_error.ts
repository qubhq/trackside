export class StateHistoryRequestError extends Error {
  override readonly name = "StateHistoryRequestError"

  constructor(issueId: string, status: number) {
    super(
      `Request for the states of issue ${issueId} failed with status ${status}`
    )
  }
}
