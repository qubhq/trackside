import { type Browser, chromium } from "playwright"
import { afterAll, beforeAll, expect, test } from "vitest"

import { CheckedPage } from "./checked_page"
import { pagesScript } from "./pages_script"
import { PublicYoutrack } from "./public_youtrack"

const BOARD_ID = "153-3672"
const BOARD_PATH = `/agiles/${BOARD_ID}/current`
const ISSUE_ID = "KT-89598"
const ISSUE_WITH_HEADINGS = "IJPL-264204"
const WIDE_WINDOW = 2200
const NARROW_WINDOW = 1400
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
    "swimlane"
  ],
  [
    "both spots of the page of an issue",
    `/issue/${ISSUE_ID}`,
    () => Promise.resolve([ISSUE_ID, ISSUE_ID]),
    "issue"
  ],
  [
    "both spots of the preview of an issue beside a list",
    `/issues?q=${ISSUE_ID}&preview=${ISSUE_ID}`,
    () => Promise.resolve([ISSUE_ID, ISSUE_ID]),
    "issue"
  ],
  [
    "every linked issue of an issue",
    `/issue/${ISSUE_ID}`,
    () => PublicYoutrack.linkedIssueIds(ISSUE_ID),
    "linked_issue"
  ]
])("shows facts in %s", async (_, path, readIssueIds, place) => {
  const issueIds = await readIssueIds()
  expect(issueIds, "YouTrack has no issue to check").not.toEqual([])

  const page = await CheckedPage.open(browser, path, script)

  await expect
    .poll(() => page.facts(place, issueIds), PAGE_LOAD)
    .toEqual({
      issueIdsNotRequested: [],
      hostsWithFacts: issueIds.length,
      requestsWithoutLogin: 0,
      errors: []
    })
  await page.close()
})

test("shows facts in both spots of the pop-up of an issue over a board", async () => {
  const swimlanes = await PublicYoutrack.swimlanes(BOARD_ID)
  const swimlane = swimlanes.find(
    ({ isResolved, isEmpty }) => !isResolved && !isEmpty
  )
  expect(swimlane, "YouTrack has no swimlane to check").toBeDefined()
  const issueId = swimlane?.issueId ?? ""

  const page = await CheckedPage.open(browser, BOARD_PATH, script)
  await page.openPopUp(issueId)

  await expect
    .poll(() => page.facts("issue", [issueId]), PAGE_LOAD)
    .toEqual({
      issueIdsNotRequested: [],
      hostsWithFacts: 2,
      requestsWithoutLogin: 0,
      errors: []
    })
  await page.close()
})

test("opens a subtask from the list of its swimlane in the pop-up of YouTrack", async () => {
  const page = await CheckedPage.open(browser, BOARD_PATH, script)

  const issueId = await page.chooseSubtaskWithCard()
  expect(issueId, "YouTrack has no subtask with a card to check").not.toBeNull()

  await expect.poll(() => page.issueIdOfPopUp(), PAGE_LOAD).toBe(issueId)
  await page.close()
})

test("shows facts on every card in view whose issue is unresolved", async () => {
  const page = await CheckedPage.open(browser, BOARD_PATH, script)

  await expect
    .poll(() => page.cardsInView(), PAGE_LOAD)
    .toEqual({ areThere: true, withoutFacts: 0 })
  await page.close()
})

test("shows how many uncategorized cards are resolved and subtasks, and their parents", async () => {
  const cards = await PublicYoutrack.uncategorizedCards(BOARD_ID)
  const subtasks = cards.filter(({ parent }) => parent !== null)
  expect(subtasks, "YouTrack has no subtask to check").not.toEqual([])
  const resolvedCards = cards.filter(({ isResolved }) => isResolved)

  const page = await CheckedPage.open(browser, BOARD_PATH, script)

  await expect
    .poll(() => page.uncategorizedRow(), PAGE_LOAD)
    .toEqual({
      badges: [
        `${resolvedCards.length}/${cards.length}`,
        subtasks.length === 1 ? "1 subtask" : `${subtasks.length} subtasks`
      ],
      parents: subtasks.map(({ parent }) => `Subtask of ${parent}`)
    })
  await page.close()
})

test("lists the headings of an issue beside its description on a wide window", async () => {
  const page = await CheckedPage.open(
    browser,
    `/issue/${ISSUE_WITH_HEADINGS}`,
    script
  )

  await page.resize(WIDE_WINDOW)

  await expect
    .poll(() => page.tableOfContents("issue_margin"), PAGE_LOAD)
    .toEqual({ hasHeadings: true, listsThem: true })
  await page.close()
})

test("lists the headings of an issue in the menu of a button on a narrow window", async () => {
  const page = await CheckedPage.open(
    browser,
    `/issue/${ISSUE_WITH_HEADINGS}`,
    script
  )
  await page.resize(NARROW_WINDOW)

  await page.openTableOfContents()

  await expect
    .poll(() => page.tableOfContents("issue_toolbar"), PAGE_LOAD)
    .toEqual({ hasHeadings: true, listsThem: true })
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
