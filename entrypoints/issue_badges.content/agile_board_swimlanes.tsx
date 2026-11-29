import type { Settings } from "~/settings/types"
import type { Issue } from "~/youtrack/types"

import { BadgeHosts } from "./badge_hosts"
import { HostedIssues } from "./hosted_issues"
import { PriorityBadge } from "./priority_badge"
import { StateBadge } from "./state_badge"

const SWIMLANE_HOSTS = new BadgeHosts(
  ".yt-agile-table__row-title__summary .yt-swimlane-issue-id",
  (anchor) => anchor.textContent
)

export function AgileBoardSwimlanes({ settings }: { settings: Settings }) {
  return (
    <HostedIssues
      badgeHosts={SWIMLANE_HOSTS}
      settings={settings}
      Badges={SwimlaneBadges}
    />
  )
}

function SwimlaneBadges({ issue }: { issue: Issue }) {
  return (
    <>
      {issue.priority && <PriorityBadge priority={issue.priority} />}
      {issue.state && <StateBadge state={issue.state} />}
    </>
  )
}
