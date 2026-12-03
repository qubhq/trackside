import { useEffect, useState } from "react"
import useSWR, { type SWRConfiguration } from "swr"

import { LATEST_STATE_CHANGE_REQUEST } from "~/utils/page_requests/latest_state_change_request"
import type { FieldValue, Issue } from "~/utils/youtrack_api/types"

import type { PageYoutrack } from "../page_youtrack_context"
import { reportRequestError } from "../report_request_error"
import { usePageYoutrack } from "../use_page_youtrack"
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
  const { request, revision } = usePageYoutrack()
  const { data } = useSWR(
    { issueId: id, stateName: state.name, createdAt, updatedAt, revision },
    (stateSince) => requestStateSince(request, stateSince),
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

type StateSinceRequest = {
  issueId: string
  stateName: string
  createdAt: number
  updatedAt: number
}

async function requestStateSince(
  request: PageYoutrack["request"],
  { issueId, stateName, createdAt }: StateSinceRequest
): Promise<StateSince> {
  const stateChange = await request(LATEST_STATE_CHANGE_REQUEST, { issueId })
  if (!stateChange) return { stateName, since: createdAt }

  const isOfState = stateChange.stateName === stateName
  return { stateName, since: isOfState ? stateChange.changedAt : null }
}
