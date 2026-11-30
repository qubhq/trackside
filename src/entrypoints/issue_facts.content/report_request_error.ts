import { ConnectionCheckRequest } from "~/utils/connection/connection_check_request"
import { TokenRejectedError } from "~/utils/youtrack_api/token_rejected_error"

export function reportRequestError(error: unknown) {
  reportError(error)
  if (error instanceof TokenRejectedError) {
    ConnectionCheckRequest.send()
  }
}
