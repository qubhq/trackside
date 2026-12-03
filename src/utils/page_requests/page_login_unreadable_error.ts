export class PageLoginUnreadableError extends Error {
  override readonly name = "PageLoginUnreadableError"

  constructor(cause: unknown) {
    super("The login of the page could not be read", { cause })
  }
}
