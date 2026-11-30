import { use, useEffect, useState } from "react"
import useSWR, { type SWRConfiguration } from "swr"

import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import type { FieldValue, Issue } from "~/utils/youtrack_api/types"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

import { reportRequestError } from "./report_request_error"
import { SettingsContext } from "./settings_context"
import { TimeInState } from "./time_in_state"

const MINUTE_MS = 60_000

const REQUEST_ONCE_PER_UPDATE: SWRConfiguration = {
  keepPreviousData: true,
  revalidateIfStale: false,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  shouldRetryOnError: false,
  onError: reportRequestError
}

export type UnresolvedIssue = Issue & { state: FieldValue }

type StateSince = { stateName: string; since: number | null }

export function isUnresolvedInState(issue: Issue): issue is UnresolvedIssue {
  return issue.state !== null && !issue.isResolved
}

export function useTimeInState({
  id,
  state,
  createdAt,
  updatedAt
}: UnresolvedIssue) {
  const now = useNow()
  const settings = use(SettingsContext)
  const { data } = useSWR(
    { issueId: id, stateName: state.name, createdAt, updatedAt, ...settings },
    requestStateSince,
    REQUEST_ONCE_PER_UPDATE
  )
  const since = data?.stateName === state.name ? data.since : null

  return since === null ? null : new TimeInState(state.name, since, now)
}

function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), MINUTE_MS)
    return () => clearInterval(timer)
  }, [])

  return now
}

type StateSinceRequest = Settings & {
  issueId: string
  stateName: string
  createdAt: number
  updatedAt: number
}

async function requestStateSince({
  issueId,
  stateName,
  createdAt,
  baseURL,
  youtrackToken
}: StateSinceRequest): Promise<StateSince> {
  const client = new YoutrackClient(new BaseURL(baseURL), youtrackToken)
  const stateChange = await client.latestStateChange(issueId)
  if (!stateChange) return { stateName, since: createdAt }

  const isOfState = stateChange.stateName === stateName
  return { stateName, since: isOfState ? stateChange.changedAt : null }
}
