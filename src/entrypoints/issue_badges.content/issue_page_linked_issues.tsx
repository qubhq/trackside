import { FEATURE_GROUPS } from "~/utils/features/feature_groups"

import { AssigneeBadge } from "./assignee_badge"
import { BadgeHosts } from "./badge_hosts"
import { BlockedBadge } from "./blocked_badge"
import { FeatureGroupBadges } from "./feature_group_badges"
import { StateBadge } from "./state_badge"
import { SubtaskProgressBadge } from "./subtask_progress_badge"
import { TimeInStateBadge } from "./time_in_state_badge"
import type { BadgesByFeatureId, IssueBadgeProps } from "./types"

const LINKED_ISSUE_HOSTS = new BadgeHosts(
  "[data-test=linked-ticket]",
  (anchor) => anchor.querySelector("[data-test~=item-id-link]")?.textContent
)

const LINKED_ISSUE_BADGES: BadgesByFeatureId<
  typeof FEATURE_GROUPS.linkedIssues
> = {
  linked_issue_state: StateBadge,
  linked_issue_time_in_state: TimeInStateBadge,
  linked_issue_blocked: BlockedBadge,
  linked_issue_subtask_progress: SubtaskProgressBadge,
  linked_issue_assignee: LinkedIssueAssigneeBadge
}

export function IssuePageLinkedIssues() {
  return (
    <FeatureGroupBadges
      featureGroup={FEATURE_GROUPS.linkedIssues}
      badgesByFeatureId={LINKED_ISSUE_BADGES}
      badgeHosts={LINKED_ISSUE_HOSTS}
    />
  )
}

function LinkedIssueAssigneeBadge({ issue: { assignee } }: IssueBadgeProps) {
  return assignee && <AssigneeBadge assignee={assignee} round />
}
