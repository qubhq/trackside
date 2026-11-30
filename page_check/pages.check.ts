import { type Browser, chromium } from "playwright"
import { afterAll, beforeAll, expect, test } from "vitest"

import { CheckedPage } from "./checked_page"
import { pagesScript } from "./pages_script"
import { PublicYoutrack } from "./public_youtrack"

const BOARD_ID = "153-3672"
const BOARD_PATH = `/agiles/${BOARD_ID}/current`
const ISSUE_ID = "KT-89598"
const PAGE_LOAD = { timeout: 60_000, interval: 1000 }

let browser: Browser
let script: string

beforeAll(async () => {
  script = await pagesScript()
  browser = await chromium.launch({ channel: "chrome" })
})

afterAll(() => browser.close())

test.each([
  [
    "every swimlane of a board",
    BOARD_PATH,
    async () =>
      (await PublicYoutrack.swimlanes(BOARD_ID)).map(({ issueId }) => issueId),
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

test("collapses every swimlane of a board, without saving it in YouTrack", async () => {
  const issueIds = await issueIdsOfExpandedSwimlanes(() => true)
  const page = await CheckedPage.open(browser, BOARD_PATH, script)

  await page.collapseSwimlanes()

  await expect
    .poll(() => page.issueIdsOfCollapsedSwimlanes(), PAGE_LOAD)
    .toEqual(issueIds)
  expect(page.swimlaneSaves()).toEqual([])
  await page.close()
})

test.each([
  ["resolved", "collapse_resolved_swimlanes", "isResolved"],
  ["empty", "collapse_empty_swimlanes", "isEmpty"]
] as const)(
  "collapses the %s swimlanes of a board, and no other",
  async (_, featureId, kind) => {
    const issueIds = await issueIdsOfExpandedSwimlanes(
      (swimlane) => swimlane[kind]
    )

    const page = await CheckedPage.open(browser, BOARD_PATH, script, [
      featureId
    ])

    await expect
      .poll(() => page.issueIdsOfCollapsedSwimlanes(), PAGE_LOAD)
      .toEqual(issueIds)
    await page.close()
  }
)

type BoardSwimlane = Awaited<
  ReturnType<typeof PublicYoutrack.swimlanes>
>[number]

async function issueIdsOfExpandedSwimlanes(
  isOfKind: (swimlane: BoardSwimlane) => boolean
) {
  const swimlanes = await PublicYoutrack.swimlanes(BOARD_ID)
  const issueIds = swimlanes
    .filter((swimlane) => !swimlane.isCollapsedInYoutrack && isOfKind(swimlane))
    .map(({ issueId }) => issueId)
  expect(issueIds, "YouTrack has no swimlane to check").not.toEqual([])

  return issueIds
}
