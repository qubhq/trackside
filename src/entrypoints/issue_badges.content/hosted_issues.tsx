import { type ComponentType, memo, use, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import useSWR, { type SWRConfiguration } from "swr"

import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import type { Issue } from "~/utils/youtrack_api/types"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

import type { BadgeHosts } from "./badge_hosts"
import { SettingsContext } from "./settings_context"

export const REQUEST_INTERVAL_MS = 60_000

const REQUEST_WHILE_MOUNTED: SWRConfiguration = {
  refreshInterval: REQUEST_INTERVAL_MS,
  shouldRetryOnError: false,
  onError: (error) => reportError(error)
}

type BadgesComponent = ComponentType<{ issue: Issue }>

type HostedIssuesProps = {
  badgeHosts: BadgeHosts
  Badges: BadgesComponent
}

export function HostedIssues({ badgeHosts, Badges }: HostedIssuesProps) {
  const hosts = useSyncExternalStore(badgeHosts.subscribe, badgeHosts.snapshot)

  return hosts.map(({ id, issueId, shadowRoot }) =>
    createPortal(
      <HostedIssue issueId={issueId} Badges={Badges} />,
      shadowRoot,
      id
    )
  )
}

type HostedIssueProps = {
  issueId: string
  Badges: BadgesComponent
}

const HostedIssue = memo(function HostedIssue({
  issueId,
  Badges
}: HostedIssueProps) {
  const issue = useIssue(issueId)

  return issue && <Badges issue={issue} />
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
