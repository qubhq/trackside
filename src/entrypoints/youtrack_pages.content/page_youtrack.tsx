import { type ReactNode, useEffect, useState } from "react"

import type { PageRequest } from "~/utils/page_requests/page_request"
import { SettingsChange } from "~/utils/settings/settings_change"
import { BaseURL } from "~/utils/youtrack_api/base_url"

import { PageFailureTracker } from "./page_failure_tracker"
import { PageYoutrackContext } from "./page_youtrack_context"

type PageYoutrackProps = {
  pageOrigin: string
  children: ReactNode
}

export function PageYoutrack({ pageOrigin, children }: PageYoutrackProps) {
  const [revision, setRevision] = useState(0)
  const [failureTracker] = useState(() => new PageFailureTracker())
  useEffect(
    () => SettingsChange.listen(() => setRevision((latest) => latest + 1)),
    []
  )
  const baseURL = new BaseURL(pageOrigin)

  function request<Params, Answer>(
    pageRequest: PageRequest<Params, Answer>,
    params: Params
  ) {
    return failureTracker.track(
      pageRequest.name,
      pageRequest.send(baseURL, params)
    )
  }

  return (
    <PageYoutrackContext value={{ baseURL, revision, request }}>
      {children}
    </PageYoutrackContext>
  )
}
