import type { SWRConfiguration } from "swr"

import { reportRequestError } from "./report_request_error"

export const REQUEST_INTERVAL_MS = 60_000

export const REQUEST_WHILE_MOUNTED: SWRConfiguration = {
  refreshInterval: REQUEST_INTERVAL_MS,
  shouldRetryOnError: false,
  onError: reportRequestError
}
