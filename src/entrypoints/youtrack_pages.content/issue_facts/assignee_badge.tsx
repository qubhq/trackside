import Avatar from "@jetbrains/ring-ui-built/components/avatar/avatar"

import type { User } from "~/utils/youtrack_api/types"

import { Badge } from "./badge"

type AssigneeBadgeProps = {
  assignee: User
  round: boolean
}

export function AssigneeBadge({
  assignee: { name, avatarURL },
  round
}: AssigneeBadgeProps) {
  const label = `Assignee: ${name}`

  return (
    <Badge title={label}>
      <Avatar
        aria-label={label}
        url={avatarURL}
        username={name}
        round={round}
      />
    </Badge>
  )
}
