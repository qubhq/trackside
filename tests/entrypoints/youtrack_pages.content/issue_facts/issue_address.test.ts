import { expect, test } from "vitest"

import { IssueAddress } from "~/entrypoints/youtrack_pages.content/issue_facts/issue_address"

const ORIGIN = "https://first.youtrack.cloud"

test.each([
  ["/issue/PROJ-1", "PROJ-1"],
  ["/issue/PROJ-1/First-summary-2", "PROJ-1"],
  ["/issue/proj-1?query=a#tab", "proj-1"],
  ["/projects/PROJ/issues/PROJ-1/First-summary", "PROJ-1"],
  ["/issues?q=PROJ-2&preview=PROJ-1", "PROJ-1"],
  ["/issues/PROJ?preview=PROJ-1", "PROJ-1"],
  ["/agiles/1-2/current?issue=PROJ-1", "PROJ-1"],
  ["/issue/PROJ-1?issue=PROJ-2", "PROJ-1"]
])("has the issue of %s", (address, issueId) => {
  expect(IssueAddress.issueId(ORIGIN + address)).toBe(issueId)
})

test.each([
  "/",
  "/issues",
  "/issues/PROJ",
  "/issues?q=PROJ-1",
  "/agiles/1-2/current",
  "/articles/PROJ-A-1"
])("has no issue in %s", (address) => {
  expect(IssueAddress.issueId(ORIGIN + address)).toBeNull()
})
