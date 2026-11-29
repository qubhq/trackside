import type {
  PlasmoCSConfig,
  PlasmoCSUIProps,
  PlasmoGetInlineAnchorList
} from "plasmo"

import { PriorityBadge } from "~youtrack/priority_badge"
import { StateBadge } from "~youtrack/state_badge"
import { useIssue } from "~youtrack/use_issue"

export { getStyle } from "~youtrack/badge_style"

export const config: PlasmoCSConfig = {
  matches: ["https://*.youtrack.cloud/*"]
}

export const getInlineAnchorList: PlasmoGetInlineAnchorList = () =>
  Array.from(
    document.querySelectorAll(
      `.yt-agile-table__row-title__summary .yt-swimlane-issue-id`
    ),
    (element) => ({ element, insertPosition: "afterbegin" })
  )

const AgileBoardSwimlane = ({ anchor }: Required<PlasmoCSUIProps>) => {
  const issue = useIssue(anchor.element.textContent?.trim())

  return (
    <>
      {issue?.priority && <PriorityBadge priority={issue.priority} />}
      {issue?.state && <StateBadge state={issue.state} />}
    </>
  )
}

export default AgileBoardSwimlane
