import * as z from "zod/mini"

import type { BaseURL } from "~/utils/youtrack_api/base_url"
import { TokenRejectedError } from "~/utils/youtrack_api/token_rejected_error"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

import { PageLoginExpiredError } from "./page_login_expired_error"
import { PageLoginUnreadableError } from "./page_login_unreadable_error"

// YouTrack names its service under __youtrack__, and Ring UI keeps the access token of that service under `${serviceId}-token`, with `expires` in seconds since the epoch.
const SERVICE_KEY = "__youtrack__"
const MS_PER_SECOND = 1000

const serviceSchema = z.object({ serviceId: z.string() })
const accessTokenSchema = z.object({
  accessToken: z.string(),
  expires: z.number()
})

export class PageLogin {
  static client(baseURL: BaseURL) {
    return new YoutrackClient(baseURL, this.accessToken())
  }

  static isFailure(error: unknown) {
    return (
      error instanceof TokenRejectedError ||
      error instanceof PageLoginExpiredError ||
      error instanceof PageLoginUnreadableError
    )
  }

  private static accessToken() {
    const service = localStorage.getItem(SERVICE_KEY)
    if (service === null) return null

    const { serviceId } = this.stored(serviceSchema, service)
    const storedToken = localStorage.getItem(`${serviceId}-token`)
    if (storedToken === null) return null

    const { accessToken, expires } = this.stored(accessTokenSchema, storedToken)
    if (expires * MS_PER_SECOND <= Date.now()) {
      throw new PageLoginExpiredError()
    }

    return accessToken
  }

  private static stored<Stored>(schema: z.ZodMiniType<Stored>, json: string) {
    try {
      return schema.parse(JSON.parse(json))
    } catch (error) {
      throw new PageLoginUnreadableError(error)
    }
  }
}
