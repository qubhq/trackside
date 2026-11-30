import type { IssueBadgeProps } from "./types"

export function AssigneeBadge({ issue: { assignee } }: IssueBadgeProps) {
  if (!assignee) return null

  const label = `Assignee: ${assignee.name}`

  return (
    <img
      className="ch-assignee-badge"
      src={assignee.avatarURL}
      alt={label}
      title={label}
    />
  )
}
