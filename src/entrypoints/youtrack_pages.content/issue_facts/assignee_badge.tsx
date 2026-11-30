import Avatar from "@jetbrains/ring-ui-built/components/avatar/avatar"

import { Badge } from "./badge"
import type { IssueFactProps } from "./types"

export function AssigneeBadge({ issue: { assignee } }: IssueFactProps) {
  if (!assignee) return null

  const { name, avatarURL } = assignee
  const label = `Assignee: ${name}`

  return (
    <Badge title={label}>
      <Avatar aria-label={label} url={avatarURL} username={name} />
    </Badge>
  )
}
