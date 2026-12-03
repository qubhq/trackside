import type { PageFailure } from "~/utils/page_failures/page_failure"

export class PageRequestError extends Error {
  override readonly name = "PageRequestError"

  constructor(
    message: string,
    readonly failure: PageFailure | null
  ) {
    super(message)
  }
}
