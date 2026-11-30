import { FEATURE_GROUPS } from "~/utils/features/feature_groups"

import { PageHosts } from "../page_hosts"
import { AssigneeBadge } from "./assignee_badge"
import { BlockedBadge } from "./blocked_badge"
import { FeatureGroupFacts } from "./feature_group_facts"
import linkedIssuesCSS from "./linked_issues.css?inline"
import { StateBadge } from "./state_badge"
import { SubtaskProgressBadge } from "./subtask_progress_badge"
import { TimeInStateBadge } from "./time_in_state_badge"
import type { FactsByFeatureId } from "./types"

const LINKED_ISSUE_HOSTS = new PageHosts({
  elementName: "issue-facts",
  place: "linked_issue",
  anchorSelector: "[data-test=linked-ticket]",
  subjectOfAnchor: (anchor) =>
    anchor.querySelector("[data-test~=item-id-link]")?.textContent,
  pageCSS: linkedIssuesCSS
})

const LINKED_ISSUE_BADGES: FactsByFeatureId<
  typeof FEATURE_GROUPS.linkedIssues
> = {
  linked_issue_state: StateBadge,
  linked_issue_time_in_state: TimeInStateBadge,
  linked_issue_blocked: BlockedBadge,
  linked_issue_subtask_progress: SubtaskProgressBadge,
  linked_issue_assignee: AssigneeBadge
}

export function IssuePageLinkedIssues() {
  return (
    <FeatureGroupFacts
      featureGroup={FEATURE_GROUPS.linkedIssues}
      factsByFeatureId={LINKED_ISSUE_BADGES}
      hosts={LINKED_ISSUE_HOSTS}
    />
  )
}
