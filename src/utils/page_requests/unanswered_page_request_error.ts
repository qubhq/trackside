export class UnansweredPageRequestError extends Error {
  override readonly name = "UnansweredPageRequestError"

  constructor(requestName: string) {
    super(`Nothing answered the page request "${requestName}"`)
  }
}
