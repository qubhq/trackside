import type { User } from "~/utils/youtrack_api/types"

export function AssigneeBadge({ assignee }: { assignee: User }) {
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
