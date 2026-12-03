import { TokenRejectedError } from "~/utils/youtrack_api/token_rejected_error"
import { YoutrackRequestError } from "~/utils/youtrack_api/youtrack_request_error"
import { YoutrackUnreachableError } from "~/utils/youtrack_api/youtrack_unreachable_error"

import { PageNotConnectedError } from "./page_not_connected_error"

const NOT_READABLE_STATUSES = new Set([403, 404])

export type RequestErrorKind =
  | "rejected"
  | "no_token"
  | "unreachable"
  | "not_readable"
  | "failed"

export function requestErrorKind(error: unknown): RequestErrorKind {
  if (error instanceof TokenRejectedError) return "rejected"
  if (error instanceof PageNotConnectedError) return "no_token"
  if (error instanceof YoutrackUnreachableError) return "unreachable"

  const isNotReadable =
    error instanceof YoutrackRequestError &&
    NOT_READABLE_STATUSES.has(error.status)
  return isNotReadable ? "not_readable" : "failed"
}
