import { FEATURE_GROUPS } from "~/utils/features/feature_groups"

import { AssigneeBadge } from "./assignee_badge"
import { BadgeHosts } from "./badge_hosts"
import { BlockedBadge } from "./blocked_badge"
import { FeatureGroupBadges } from "./feature_group_badges"
import { FieldValueBadge } from "./field_value_badge"
import { StateBadge } from "./state_badge"
import { TextBadge } from "./text_badge"
import { TimeInStateBadge } from "./time_in_state_badge"
import type { BadgesByFeatureId, IssueBadgeProps } from "./types"

const SWIMLANE_HOSTS = new BadgeHosts(
  ".yt-agile-table__row-title__summary .yt-swimlane-issue-id",
  (anchor) => anchor.textContent
)

const SWIMLANE_BADGES: BadgesByFeatureId<typeof FEATURE_GROUPS.swimlanes> = {
  swimlane_priority: PriorityBadge,
  swimlane_state: StateBadge,
  swimlane_time_in_state: TimeInStateBadge,
  swimlane_blocked: BlockedBadge,
  swimlane_subtask_progress: SubtaskProgressBadge,
  swimlane_assignee: SwimlaneAssigneeBadge
}

export function AgileBoardSwimlanes() {
  return (
    <FeatureGroupBadges
      featureGroup={FEATURE_GROUPS.swimlanes}
      badgesByFeatureId={SWIMLANE_BADGES}
      badgeHosts={SWIMLANE_HOSTS}
    />
  )
}

function PriorityBadge({ issue: { priority } }: IssueBadgeProps) {
  return priority && <FieldValueBadge value={priority} />
}

function SubtaskProgressBadge({ issue: { subtaskProgress } }: IssueBadgeProps) {
  if (!subtaskProgress) return null

  const { resolvedCount, subtaskCount } = subtaskProgress

  return (
    <TextBadge title={`Resolved subtasks: ${resolvedCount} of ${subtaskCount}`}>
      {`${resolvedCount}/${subtaskCount}`}
    </TextBadge>
  )
}

function SwimlaneAssigneeBadge({ issue: { assignee } }: IssueBadgeProps) {
  return assignee && <AssigneeBadge assignee={assignee} round={false} />
}
