import { PageRequestError } from "~/utils/page_requests/page_request_error"

export function reportRequestError(error: unknown) {
  if (error instanceof PageRequestError) return

  reportError(error)
}
