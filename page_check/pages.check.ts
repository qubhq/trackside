import { type Browser, chromium } from "playwright"
import { afterAll, beforeAll, expect, test } from "vitest"

import { CheckedPage } from "./checked_page"
import { factsScript } from "./facts_script"
import { PublicYoutrack } from "./public_youtrack"

const BOARD_ID = "153-3672"
const ISSUE_ID = "KT-89598"
const PAGE_LOAD = { timeout: 60_000, interval: 1000 }

let browser: Browser
let script: string

beforeAll(async () => {
  script = await factsScript()
  browser = await chromium.launch({ channel: "chrome" })
})

afterAll(() => browser.close())

test.each([
  [
    "every swimlane of a board",
    `/agiles/${BOARD_ID}/current`,
    () => PublicYoutrack.issueIdsInSwimlanes(BOARD_ID),
    0
  ],
  [
    "an issue, in two spots, and every linked issue of it",
    `/issue/${ISSUE_ID}`,
    async () => [ISSUE_ID, ...(await PublicYoutrack.linkedIssueIds(ISSUE_ID))],
    1
  ]
])("shows facts in %s", async (_, path, readIssueIds, furtherHosts) => {
  const issueIds = await readIssueIds()
  expect(issueIds, "YouTrack has no issue to check").not.toEqual([])

  const page = await CheckedPage.open(browser, path, script)

  await expect
    .poll(() => page.facts(), PAGE_LOAD)
    .toEqual({
      issueIds: issueIds.toSorted(),
      hostsWithFacts: issueIds.length + furtherHosts,
      errors: []
    })
  await page.close()
})
