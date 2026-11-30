import { AgileBoardCards } from "./agile_board_cards"
import { AgileBoardSwimlanes } from "./agile_board_swimlanes"
import { IssuePage } from "./issue_page"
import { IssuePageLinkedIssues } from "./issue_page_linked_issues"

export function IssueFacts() {
  return (
    <>
      <AgileBoardSwimlanes />
      <AgileBoardCards />
      <IssuePageLinkedIssues />
      <IssuePage />
    </>
  )
}
