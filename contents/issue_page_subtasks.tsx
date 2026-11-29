import type {
  PlasmoCSConfig,
  PlasmoCSUIProps,
  PlasmoGetInlineAnchorList
} from "plasmo"

import { StateBadge } from "~youtrack/state_badge"
import { useIssue } from "~youtrack/use_issue"

export { getStyle } from "~youtrack/badge_style"

export const config: PlasmoCSConfig = {
  matches: ["https://*.youtrack.cloud/*"]
}

export const getInlineAnchorList: PlasmoGetInlineAnchorList = () =>
  Array.from(
    document.querySelectorAll(`[data-test=linked-ticket]`),
    (element) => ({ element, insertPosition: "afterbegin" })
  )

const IssuePageSubtask = ({ anchor }: Required<PlasmoCSUIProps>) => {
  const issue = useIssue(
    anchor.element
      .querySelector(`[data-test~=item-id-link]`)
      ?.textContent?.trim()
  )

  return issue?.state && <StateBadge state={issue.state} />
}

export default IssuePageSubtask
