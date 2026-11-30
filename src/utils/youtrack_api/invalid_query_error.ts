export class InvalidQueryError extends Error {
  override readonly name = "InvalidQueryError"

  constructor(query: string) {
    super(`YouTrack cannot read the query "${query}"`)
  }
}
