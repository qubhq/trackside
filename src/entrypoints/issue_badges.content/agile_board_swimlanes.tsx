import type { Issue, SubtaskProgress } from "~/utils/youtrack_api/types"

import { AssigneeBadge } from "./assignee_badge"
import { BadgeHosts } from "./badge_hosts"
import { BlockedBadge } from "./blocked_badge"
import { FieldValueBadge } from "./field_value_badge"
import { HostedIssues } from "./hosted_issues"

const SWIMLANE_HOSTS = new BadgeHosts(
  ".yt-agile-table__row-title__summary .yt-swimlane-issue-id",
  (anchor) => anchor.textContent
)

export function AgileBoardSwimlanes() {
  return <HostedIssues badgeHosts={SWIMLANE_HOSTS} Badges={SwimlaneBadges} />
}

function SwimlaneBadges({ issue }: { issue: Issue }) {
  return (
    <>
      {issue.priority && <FieldValueBadge value={issue.priority} />}
      {issue.state && <FieldValueBadge value={issue.state} />}
      {issue.blockers.length > 0 && <BlockedBadge blockers={issue.blockers} />}
      {issue.subtaskProgress && (
        <SubtaskProgressBadge progress={issue.subtaskProgress} />
      )}
      {issue.assignee && <AssigneeBadge assignee={issue.assignee} />}
    </>
  )
}

function SubtaskProgressBadge({ progress }: { progress: SubtaskProgress }) {
  const { resolvedCount, subtaskCount } = progress

  return (
    <span
      className="ch-badge"
      title={`Resolved subtasks: ${resolvedCount} of ${subtaskCount}`}>
      {`${resolvedCount}/${subtaskCount}`}
    </span>
  )
}
