import type { SavedYoutrack } from "~/utils/settings/saved_youtrack"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import { TokenRejectedError } from "~/utils/youtrack_api/token_rejected_error"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"
import { YoutrackNotFoundError } from "~/utils/youtrack_api/youtrack_not_found_error"

import type { Connection } from "./types"

export class YoutrackConnections {
  static async request(youtracks: readonly SavedYoutrack[]) {
    const connections = await Promise.all(
      youtracks.map(
        async (youtrack) =>
          [youtrack.origin, await this.connection(youtrack)] as const
      )
    )

    return new Map(connections)
  }

  private static async connection({
    origin,
    youtrackToken
  }: SavedYoutrack): Promise<Connection> {
    try {
      const client = new YoutrackClient(new BaseURL(origin), youtrackToken)
      return { status: "connected", user: await client.currentUser() }
    } catch (error) {
      if (error instanceof TokenRejectedError) return { status: "rejected" }
      if (error instanceof YoutrackNotFoundError) return { status: "not_found" }

      reportError(error)
      return { status: "failed" }
    }
  }
}
