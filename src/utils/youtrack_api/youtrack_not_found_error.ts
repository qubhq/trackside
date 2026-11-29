export class YoutrackNotFoundError extends Error {
  override readonly name = "YoutrackNotFoundError"

  constructor(origin: string) {
    super(`There is no YouTrack at ${origin}`)
  }
}
