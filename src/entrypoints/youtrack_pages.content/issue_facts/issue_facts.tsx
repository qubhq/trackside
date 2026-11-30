import { AgileBoardSwimlanes } from "./agile_board_swimlanes"
import { IssuePage } from "./issue_page"
import { IssuePageLinkedIssues } from "./issue_page_linked_issues"

export function IssueFacts() {
  return (
    <>
      <AgileBoardSwimlanes />
      <IssuePageLinkedIssues />
      <IssuePage />
    </>
  )
}
