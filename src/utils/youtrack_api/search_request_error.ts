export class SearchRequestError extends Error {
  override readonly name = "SearchRequestError"

  constructor(status: number) {
    super(`Request for a search failed with status ${status}`)
  }
}
