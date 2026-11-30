import { memo, use, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import useSWR, { type SWRConfiguration } from "swr"

import { ConnectionCheckRequest } from "~/utils/connection/connection_check_request"
import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import { TokenRejectedError } from "~/utils/youtrack_api/token_rejected_error"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

import type { BadgeHosts } from "./badge_hosts"
import { SettingsContext } from "./settings_context"
import type { FeatureBadge } from "./types"

export const REQUEST_INTERVAL_MS = 60_000

const REQUEST_WHILE_MOUNTED: SWRConfiguration = {
  refreshInterval: REQUEST_INTERVAL_MS,
  shouldRetryOnError: false,
  onError: reportRequestError
}

type HostedIssuesProps = {
  badgeHosts: BadgeHosts
  badges: FeatureBadge[]
}

export function HostedIssues({ badgeHosts, badges }: HostedIssuesProps) {
  const hosts = useSyncExternalStore(badgeHosts.subscribe, badgeHosts.snapshot)

  return hosts.map(({ id, issueId, shadowRoot }) =>
    createPortal(
      <HostedIssue issueId={issueId} badges={badges} />,
      shadowRoot,
      id
    )
  )
}

type HostedIssueProps = {
  issueId: string
  badges: FeatureBadge[]
}

const HostedIssue = memo(function HostedIssue({
  issueId,
  badges
}: HostedIssueProps) {
  const issue = useIssue(issueId)

  return (
    issue &&
    badges.map(({ featureId, Badge }) => (
      <Badge key={featureId} issue={issue} />
    ))
  )
})

function useIssue(issueId: string) {
  const settings = use(SettingsContext)
  const { data: issue } = useSWR(
    { issueId, ...settings },
    requestIssue,
    REQUEST_WHILE_MOUNTED
  )

  return issue
}

type IssueRequest = Settings & { issueId: string }

function requestIssue({ issueId, baseURL, youtrackToken }: IssueRequest) {
  return new YoutrackClient(new BaseURL(baseURL), youtrackToken).issue(issueId)
}

function reportRequestError(error: unknown) {
  reportError(error)
  if (error instanceof TokenRejectedError) {
    ConnectionCheckRequest.send()
  }
}
