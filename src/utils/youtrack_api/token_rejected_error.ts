export class TokenRejectedError extends Error {
  override readonly name = "TokenRejectedError"

  constructor() {
    super("YouTrack rejected the token")
  }
}
