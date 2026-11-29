import type { Issue } from "~/utils/youtrack_api/types"

import { AssigneeBadge } from "./assignee_badge"
import { BadgeHosts } from "./badge_hosts"
import { BlockedBadge } from "./blocked_badge"
import { FieldValueBadge } from "./field_value_badge"
import { HostedIssues } from "./hosted_issues"

const LINKED_ISSUE_HOSTS = new BadgeHosts(
  "[data-test=linked-ticket]",
  (anchor) => anchor.querySelector("[data-test~=item-id-link]")?.textContent
)

export function IssuePageLinkedIssues() {
  return (
    <HostedIssues badgeHosts={LINKED_ISSUE_HOSTS} Badges={LinkedIssueBadges} />
  )
}

function LinkedIssueBadges({ issue }: { issue: Issue }) {
  return (
    <>
      {issue.state && <FieldValueBadge value={issue.state} />}
      {issue.blockers.length > 0 && <BlockedBadge blockers={issue.blockers} />}
      {issue.assignee && <AssigneeBadge assignee={issue.assignee} />}
    </>
  )
}
