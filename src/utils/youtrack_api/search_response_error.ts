export class SearchResponseError extends Error {
  override readonly name = "SearchResponseError"

  constructor(cause: unknown) {
    super("The response to a search could not be read", { cause })
  }
}
