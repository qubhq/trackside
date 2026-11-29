import type { Issue } from "~/utils/youtrack_api/types"

import { BadgeHosts } from "./badge_hosts"
import { FieldValueBadge } from "./field_value_badge"
import { HostedIssues } from "./hosted_issues"

const SUBTASK_HOSTS = new BadgeHosts(
  "[data-test=linked-ticket]",
  (anchor) => anchor.querySelector("[data-test~=item-id-link]")?.textContent
)

export function IssuePageSubtasks() {
  return <HostedIssues badgeHosts={SUBTASK_HOSTS} Badges={SubtaskBadges} />
}

function SubtaskBadges({ issue }: { issue: Issue }) {
  return issue.state && <FieldValueBadge value={issue.state} />
}
