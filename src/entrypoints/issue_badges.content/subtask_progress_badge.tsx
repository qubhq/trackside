import { TextBadge } from "./text_badge"
import type { IssueBadgeProps } from "./types"

export function SubtaskProgressBadge({
  issue: { subtaskProgress }
}: IssueBadgeProps) {
  if (!subtaskProgress) return null

  const { resolvedCount, subtaskCount } = subtaskProgress

  return (
    <TextBadge title={`Resolved subtasks: ${resolvedCount} of ${subtaskCount}`}>
      {`${resolvedCount}/${subtaskCount}`}
    </TextBadge>
  )
}
