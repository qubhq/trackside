export class YoutrackUnreachableError extends Error {
  override readonly name = "YoutrackUnreachableError"

  constructor(origin: string, cause: unknown) {
    super(`YouTrack at ${origin} could not be reached`, { cause })
  }
}
