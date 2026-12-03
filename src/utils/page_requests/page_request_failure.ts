import type { PageFailure } from "~/utils/page_failures/page_failure"

import { PageLoginExpiredError } from "./page_login_expired_error"
import { PageRequestError } from "./page_request_error"
import { type RequestErrorKind, requestErrorKind } from "./request_error_kind"

const FAILURE_OF_KIND: Record<
  Exclude<RequestErrorKind, "no_token">,
  PageFailure | null
> = {
  rejected: "token_rejected",
  failed: "request_failed",
  unreachable: null,
  not_readable: null
}

export class PageRequestFailure {
  static ofError(error: unknown): PageFailure | null {
    return error instanceof PageRequestError
      ? error.failure
      : this.ofKind(requestErrorKind(error), null)
  }

  static ofKind(
    kind: RequestErrorKind,
    loginError: unknown
  ): PageFailure | null {
    if (kind !== "no_token") return FAILURE_OF_KIND[kind]

    return loginError instanceof PageLoginExpiredError ? null : "login_rejected"
  }
}
