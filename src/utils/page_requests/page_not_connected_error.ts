export class PageNotConnectedError extends Error {
  override readonly name = "PageNotConnectedError"

  constructor(pageOrigin: string) {
    super(`The settings do not connect to the YouTrack of ${pageOrigin}`)
  }
}
