import type { Blocker } from "~/utils/youtrack_api/types"

export function BlockedBadge({ blockers }: { blockers: Blocker[] }) {
  const dependencies = blockers.map(({ issueId, summary }) =>
    summary ? `Depends on ${issueId} ${summary}` : `Depends on ${issueId}`
  )

  return (
    <span className="ch-badge ch-blocked-badge" title={dependencies.join("\n")}>
      Blocked
    </span>
  )
}
