export class IssueRequestError extends Error {
  override readonly name = "IssueRequestError"

  constructor(issueId: string, status: number) {
    super(`Request for issue ${issueId} failed with status ${status}`)
  }
}
