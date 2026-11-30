import Tag, { TagType } from "@jetbrains/ring-ui-built/components/tag/tag"

import { Badge } from "./badge"
import type { IssueBadgeProps } from "./types"

export function BlockedBadge({ issue: { blockers } }: IssueBadgeProps) {
  if (blockers.length === 0) return null

  const dependencies = blockers.map(({ issueId, summary }) =>
    summary ? `Depends on ${issueId} ${summary}` : `Depends on ${issueId}`
  )

  return (
    <Badge title={dependencies.join("\n")}>
      <Tag readOnly interactive={false} tagType={TagType.ERROR}>
        Blocked
      </Tag>
    </Badge>
  )
}
