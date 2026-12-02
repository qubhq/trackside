import Icon from "@jetbrains/ring-ui-built/components/icon/icon"

import type { SubtaskProgress } from "~/utils/youtrack_api/types"

import subtasksIcon from "./subtasks_icon.svg?raw"

type SubtaskCountProps = {
  progress: SubtaskProgress
}

export function SubtaskCount({
  progress: { resolvedCount, subtaskCount }
}: SubtaskCountProps) {
  return (
    <>
      <Icon glyph={subtasksIcon} /> {`${resolvedCount}/${subtaskCount}`}
    </>
  )
}
