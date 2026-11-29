import type { Settings } from "~/utils/settings/types"
import type { Issue } from "~/utils/youtrack_api/types"

import { BadgeHosts } from "./badge_hosts"
import { FieldValueBadge } from "./field_value_badge"
import { HostedIssues } from "./hosted_issues"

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
      {issue.priority && <FieldValueBadge value={issue.priority} />}
      {issue.state && <FieldValueBadge value={issue.state} />}
    </>
  )
}
