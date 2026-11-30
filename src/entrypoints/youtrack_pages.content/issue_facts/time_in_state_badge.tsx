import { TextBadge } from "./text_badge"
import type { IssueFactProps } from "./types"
import {
  isUnresolvedInState,
  type UnresolvedIssue,
  useTimeInState
} from "./use_time_in_state"

export function TimeInStateBadge({ issue }: IssueFactProps) {
  return isUnresolvedInState(issue) && <UnresolvedBadge issue={issue} />
}

function UnresolvedBadge({ issue }: { issue: UnresolvedIssue }) {
  const timeInState = useTimeInState(issue)

  return (
    timeInState && (
      <TextBadge title={timeInState.start}>
        {timeInState.shortDuration}
      </TextBadge>
    )
  )
}
