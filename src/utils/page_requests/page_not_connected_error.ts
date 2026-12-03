export class PageNotConnectedError extends Error {
  override readonly name = "PageNotConnectedError"

  constructor(pageOrigin: string) {
    super(`No token is saved for the YouTrack of ${pageOrigin}`)
  }
}
