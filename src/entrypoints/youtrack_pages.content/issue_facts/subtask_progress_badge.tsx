import { TextBadge } from "./text_badge"
import type { IssueFactProps } from "./types"

export function SubtaskProgressBadge({
  issue: { subtaskProgress }
}: IssueFactProps) {
  if (!subtaskProgress) return null

  const { resolvedCount, subtaskCount } = subtaskProgress

  return (
    <TextBadge title={`Resolved subtasks: ${resolvedCount} of ${subtaskCount}`}>
      {`${resolvedCount}/${subtaskCount}`}
    </TextBadge>
  )
}
