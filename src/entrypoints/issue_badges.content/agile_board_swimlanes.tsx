import { AssigneeBadge } from "./assignee_badge"
import { BadgeHosts } from "./badge_hosts"
import { BlockedBadge } from "./blocked_badge"
import { FieldValueBadge } from "./field_value_badge"
import { HostedIssues } from "./hosted_issues"
import { StateBadge } from "./state_badge"
import type { IssueBadgeProps } from "./types"

const SWIMLANE_HOSTS = new BadgeHosts(
  ".yt-agile-table__row-title__summary .yt-swimlane-issue-id",
  (anchor) => anchor.textContent
)

export function AgileBoardSwimlanes() {
  return <HostedIssues badgeHosts={SWIMLANE_HOSTS} Badges={SwimlaneBadges} />
}

function SwimlaneBadges({ issue }: IssueBadgeProps) {
  return (
    <>
      <PriorityBadge issue={issue} />
      <StateBadge issue={issue} />
      <BlockedBadge issue={issue} />
      <SubtaskProgressBadge issue={issue} />
      <AssigneeBadge issue={issue} />
    </>
  )
}

function PriorityBadge({ issue: { priority } }: IssueBadgeProps) {
  return priority && <FieldValueBadge value={priority} />
}

function SubtaskProgressBadge({ issue: { subtaskProgress } }: IssueBadgeProps) {
  if (!subtaskProgress) return null

  const { resolvedCount, subtaskCount } = subtaskProgress

  return (
    <span
      className="ch-badge"
      title={`Resolved subtasks: ${resolvedCount} of ${subtaskCount}`}>
      {`${resolvedCount}/${subtaskCount}`}
    </span>
  )
}
