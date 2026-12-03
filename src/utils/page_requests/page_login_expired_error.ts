export class PageLoginExpiredError extends Error {
  override readonly name = "PageLoginExpiredError"

  constructor() {
    super("The login of the page has expired")
  }
}
