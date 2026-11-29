import { memo, useSyncExternalStore, type ComponentType } from "react"
import { createPortal } from "react-dom"

import type { Issue } from "~/utils/youtrack_api/types"

import type { BadgeHosts } from "./badge_hosts"
import { useIssue } from "./use_issue"

type IssueBadgesComponent = ComponentType<{ issue: Issue }>

type HostedIssuesProps = {
  badgeHosts: BadgeHosts
  Badges: IssueBadgesComponent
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
  Badges: IssueBadgesComponent
}

const HostedIssue = memo(function HostedIssue({
  issueId,
  Badges
}: HostedIssueProps) {
  const issue = useIssue(issueId)

  return issue && <Badges issue={issue} />
})
