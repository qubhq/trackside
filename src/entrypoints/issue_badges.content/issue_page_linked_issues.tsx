import { AssigneeBadge } from "./assignee_badge"
import { BadgeHosts } from "./badge_hosts"
import { BlockedBadge } from "./blocked_badge"
import { HostedIssues } from "./hosted_issues"
import { StateBadge } from "./state_badge"
import type { IssueBadgeProps } from "./types"

const LINKED_ISSUE_HOSTS = new BadgeHosts(
  "[data-test=linked-ticket]",
  (anchor) => anchor.querySelector("[data-test~=item-id-link]")?.textContent
)

export function IssuePageLinkedIssues() {
  return (
    <HostedIssues badgeHosts={LINKED_ISSUE_HOSTS} Badges={LinkedIssueBadges} />
  )
}

function LinkedIssueBadges({ issue }: IssueBadgeProps) {
  return (
    <>
      <StateBadge issue={issue} />
      <BlockedBadge issue={issue} />
      <AssigneeBadge issue={issue} />
    </>
  )
}
