import { useSyncExternalStore, type ComponentType } from "react"
import { createPortal } from "react-dom"
import useSWR, { type SWRConfiguration } from "swr"

import type { Settings } from "~/utils/settings/types"
import type { Issue } from "~/utils/youtrack_api/types"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

import type { BadgeHosts } from "./badge_hosts"

const REQUEST_ONCE_PER_MOUNT: SWRConfiguration = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  shouldRetryOnError: false,
  onError: (error) => reportError(error)
}

type IssueBadgesComponent = ComponentType<{ issue: Issue }>

type HostedIssuesProps = {
  badgeHosts: BadgeHosts
  settings: Settings
  Badges: IssueBadgesComponent
}

export function HostedIssues({
  badgeHosts,
  settings,
  Badges
}: HostedIssuesProps) {
  const hosts = useSyncExternalStore(badgeHosts.subscribe, badgeHosts.snapshot)

  return hosts.map(({ id, issueId, shadowRoot }) =>
    createPortal(
      <HostedIssue issueId={issueId} settings={settings} Badges={Badges} />,
      shadowRoot,
      id
    )
  )
}

type HostedIssueProps = {
  issueId: string
  settings: Settings
  Badges: IssueBadgesComponent
}

function HostedIssue({ issueId, settings, Badges }: HostedIssueProps) {
  const { data: issue } = useSWR(
    { issueId, ...settings },
    requestIssue,
    REQUEST_ONCE_PER_MOUNT
  )

  return issue && <Badges issue={issue} />
}

type IssueRequest = Settings & { issueId: string }

function requestIssue({ issueId, baseURL, youtrackToken }: IssueRequest) {
  return new YoutrackClient(baseURL, youtrackToken).issue(issueId)
}
