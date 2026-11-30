import type { IssueBadgeProps } from "./types"

export function BlockedBadge({ issue: { blockers } }: IssueBadgeProps) {
  if (blockers.length === 0) return null

  const dependencies = blockers.map(({ issueId, summary }) =>
    summary ? `Depends on ${issueId} ${summary}` : `Depends on ${issueId}`
  )

  return (
    <span className="ch-badge ch-blocked-badge" title={dependencies.join("\n")}>
      Blocked
    </span>
  )
}
