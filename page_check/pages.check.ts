import { type Browser, chromium } from "playwright"
import { afterAll, beforeAll, expect, test } from "vitest"

import { badgesScript } from "./badges_script"
import { CheckedPage } from "./checked_page"
import { PublicYoutrack } from "./public_youtrack"

const BOARD_ID = "153-3672"
const ISSUE_ID = "KT-89598"
const PAGE_LOAD = { timeout: 60_000, interval: 1000 }

let browser: Browser
let script: string

beforeAll(async () => {
  script = await badgesScript()
  browser = await chromium.launch({ channel: "chrome" })
})

afterAll(() => browser.close())

test.each([
  [
    "every swimlane of a board",
    `/agiles/${BOARD_ID}/current`,
    () => PublicYoutrack.issueIdsInSwimlanes(BOARD_ID)
  ],
  [
    "every linked issue of an issue",
    `/issue/${ISSUE_ID}`,
    () => PublicYoutrack.linkedIssueIds(ISSUE_ID)
  ]
])("shows badges in %s", async (_, path, readIssueIds) => {
  const issueIds = await readIssueIds()
  expect(issueIds, "YouTrack has no issue to check").not.toEqual([])

  const page = await CheckedPage.open(browser, path, script)

  await expect
    .poll(() => page.badges(), PAGE_LOAD)
    .toEqual({
      issueIds: issueIds.toSorted(),
      issuesWithBadge: issueIds.length,
      errors: []
    })
  await page.close()
})
