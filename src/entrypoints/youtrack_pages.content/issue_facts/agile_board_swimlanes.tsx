import { FEATURE_GROUPS } from "~/utils/features/feature_groups"

import { PageHosts } from "../page_hosts"
import { AssigneeBadge } from "./assignee_badge"
import { BlockedBadge } from "./blocked_badge"
import { FeatureGroupFacts } from "./feature_group_facts"
import { FieldValueBadge } from "./field_value_badge"
import { StateBadge } from "./state_badge"
import { SubtaskProgressBadge } from "./subtask_progress_badge"
import { TimeInStateBadge } from "./time_in_state_badge"
import type { FactsByFeatureId, IssueFactProps } from "./types"

const ISSUE_ID = ".yt-swimlane-issue-id"

const SWIMLANE_HOSTS = new PageHosts({
  elementName: "issue-facts",
  place: "swimlane",
  anchorSelector: `.yt-agile-table__row-title__summary :has(> ${ISSUE_ID})`,
  subjectOfAnchor: (anchor) => anchor.querySelector(ISSUE_ID)?.textContent
})

const SWIMLANE_BADGES: FactsByFeatureId<typeof FEATURE_GROUPS.swimlanes> = {
  swimlane_priority: PriorityBadge,
  swimlane_state: StateBadge,
  swimlane_time_in_state: TimeInStateBadge,
  swimlane_blocked: BlockedBadge,
  swimlane_subtask_progress: SubtaskProgressBadge,
  swimlane_assignee: AssigneeBadge
}

export function AgileBoardSwimlanes() {
  return (
    <FeatureGroupFacts
      featureGroup={FEATURE_GROUPS.swimlanes}
      factsByFeatureId={SWIMLANE_BADGES}
      hosts={SWIMLANE_HOSTS}
    />
  )
}

function PriorityBadge({ issue: { priority } }: IssueFactProps) {
  return priority && <FieldValueBadge value={priority} />
}
