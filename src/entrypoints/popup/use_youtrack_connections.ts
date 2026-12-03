import useSWR, { type SWRConfiguration } from "swr"

import type { SavedYoutracks } from "~/utils/settings/saved_youtracks"

import { YoutrackConnections } from "./youtrack_connections"

const REQUEST_ONCE: SWRConfiguration = {
  revalidateOnFocus: false,
  shouldRetryOnError: false
}

export function useYoutrackConnections(youtracks: SavedYoutracks) {
  const youtracksWithTokens = youtracks.withTokens
  const { data: connections } = useSWR(
    youtracksWithTokens.map(({ origin, youtrackToken }) => [
      origin,
      youtrackToken
    ]),
    () => YoutrackConnections.request(youtracksWithTokens),
    REQUEST_ONCE
  )

  return (origin: string) => connections?.get(origin) ?? null
}
