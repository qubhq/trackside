export class IssueResponseError extends Error {
  override readonly name = "IssueResponseError"

  constructor(issueId: string, cause: unknown) {
    super(`The response for issue ${issueId} could not be read`, { cause })
  }
}
