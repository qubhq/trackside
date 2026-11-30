import { use, useEffect, useState } from "react"
import useSWR, { type SWRConfiguration } from "swr"

import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import type { Issue } from "~/utils/youtrack_api/types"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

import { reportRequestError } from "./report_request_error"
import { SettingsContext } from "./settings_context"
import { TextBadge } from "./text_badge"
import type { IssueBadgeProps } from "./types"

const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

const REQUEST_ONCE_PER_UPDATE: SWRConfiguration = {
  keepPreviousData: true,
  revalidateIfStale: false,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  shouldRetryOnError: false,
  onError: reportRequestError
}

type StateSince = { stateName: string; since: number | null }

export function TimeInStateBadge({ issue }: IssueBadgeProps) {
  const { state, isResolved } = issue

  return (
    state &&
    !isResolved && (
      <UnresolvedTimeInStateBadge issue={issue} stateName={state.name} />
    )
  )
}

type UnresolvedTimeInStateBadgeProps = { issue: Issue; stateName: string }

function UnresolvedTimeInStateBadge({
  issue,
  stateName
}: UnresolvedTimeInStateBadgeProps) {
  const since = useStateSince(issue, stateName)

  return since !== null && <TimeBadge stateName={stateName} since={since} />
}

function TimeBadge({ stateName, since }: { stateName: string; since: number }) {
  const now = useNow()
  const date = new Date(since).toLocaleDateString(undefined, {
    dateStyle: "long"
  })

  return (
    <TextBadge title={`${stateName} since ${date}`}>
      {durationLabel(Math.max(0, now - since))}
    </TextBadge>
  )
}

function useStateSince({ id, createdAt, updatedAt }: Issue, stateName: string) {
  const settings = use(SettingsContext)
  const { data } = useSWR(
    { issueId: id, stateName, createdAt, updatedAt, ...settings },
    requestStateSince,
    REQUEST_ONCE_PER_UPDATE
  )

  return data?.stateName === stateName ? data.since : null
}

function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), MINUTE_MS)
    return () => clearInterval(timer)
  }, [])

  return now
}

function durationLabel(duration: number) {
  if (duration >= DAY_MS) return `${Math.floor(duration / DAY_MS)}d`
  if (duration >= HOUR_MS) return `${Math.floor(duration / HOUR_MS)}h`

  return `${Math.floor(duration / MINUTE_MS)}m`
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
