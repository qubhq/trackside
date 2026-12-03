import { createRoot, type Root } from "react-dom/client"
import { unload } from "swr"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { REQUEST_INTERVAL_MS } from "~/entrypoints/youtrack_pages.content/request_while_mounted"
import { YoutrackPages } from "~/entrypoints/youtrack_pages.content/youtrack_pages"
import type { FeatureId } from "~/utils/features/feature_groups"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { SavedYoutracks } from "~/utils/settings/saved_youtracks"
import { SettingsStore } from "~/utils/settings/settings_store"

import { FakeServiceWorker } from "../../../support/fake_service_worker"
import { FakeYoutrack } from "../../../support/fake_youtrack"

import "@jetbrains/ring-ui-built/components/style.css"

const BASE_URL = "https://first.youtrack.cloud"
const BOARD_PATH = "/agiles/153-1/current"
const BOARD = { boardId: "153-1", sprintId: "current", filter: "" }
const TEST_PATH = location.pathname + location.search
const RESOLVED_AT = Date.UTC(2026, 0, 1)

const CARD = { idReadable: "PROJ-1", resolved: null, parent: { issues: [] } }
const RESOLVED_CARD = { ...CARD, idReadable: "PROJ-2", resolved: RESOLVED_AT }
const SUBTASK = {
  ...CARD,
  idReadable: "PROJ-3",
  parent: { issues: [{ idReadable: "PARENT-1", summary: "Parent summary" }] }
}
const SUBTASK_OF_ISSUE_WITHOUT_SUMMARY = {
  ...CARD,
  idReadable: "PROJ-4",
  parent: { issues: [{ idReadable: "PARENT-2", summary: null }] }
}

let root: Root
let youtrack: FakeYoutrack
const onYoutrackToggle = vi.fn<() => void>()

beforeEach(async () => {
  history.replaceState(null, "", BOARD_PATH)
  youtrack = new FakeYoutrack(BASE_URL, {})
  youtrack.changeUncategorizedCards(
    BOARD,
    [CARD, SUBTASK],
    [],
    [RESOLVED_CARD, SUBTASK_OF_ISSUE_WITHOUT_SUMMARY]
  )
  vi.stubGlobal("fetch", youtrack.fetch)
  await SettingsStore.save(
    new SavedYoutracks([{ origin: BASE_URL, youtrackToken: "first-token" }])
  )
  await FeatureSwitchesStore.save("card_time_in_state", false)
  await FeatureSwitchesStore.save("card_blocked", false)
  FakeServiceWorker.start(BASE_URL)
  document.body.style.setProperty("--ring-unit", "8px")
  document.body.style.setProperty("--ring-line-height", "20px")
})

afterEach(async () => {
  root.unmount()
  await vi.waitFor(() => expect(hosts()).toEqual([]))
  unload({ revalidate: false })
  document.body.replaceChildren()
  document.body.removeAttribute("style")
  onYoutrackToggle.mockReset()
  history.replaceState(null, "", TEST_PATH)
  vi.useRealTimers()
})

test("shows after the title how many uncategorized cards are resolved, and how many are subtasks", async () => {
  addRow()

  render()

  await expect.poll(badgeLabels).toEqual(["1/4", "2 subtasks"])
  expect(badges().map(({ title }) => title)).toEqual([
    "Resolved cards: 1 of 4",
    "Filter the board by cards that are subtasks"
  ])
})

test("shows one subtask", async () => {
  youtrack.changeUncategorizedCards(BOARD, [CARD, SUBTASK])
  addRow()

  render()

  await expect.poll(badgeLabels).toEqual(["0/2", "1 subtask"])
})

test("shows no number of subtasks where no card is one", async () => {
  youtrack.changeUncategorizedCards(BOARD, [CARD, RESOLVED_CARD])
  addRow()

  render()

  await expect.poll(badgeLabels).toEqual(["1/2"])
})

test("shows nothing while there are no uncategorized cards", async () => {
  youtrack.changeUncategorizedCards(BOARD, [])
  addRow()

  render()

  await vi.waitFor(() =>
    expect(youtrack.receivedBoardRequests).toEqual([BOARD])
  )
  await settle()
  expect(badgeLabels()).toEqual([])
})

test("shows the parent of a subtask on its card, and on no other", async () => {
  addRow("PROJ-1", "PROJ-2", "PROJ-3", "PROJ-4")

  render()

  await expect
    .poll(lines)
    .toEqual(["Subtask of PARENT-1 Parent summary", "Subtask of PARENT-2"])
  expect(
    lineElements().map((line) => cardOf(line).dataset.testIssueId)
  ).toEqual(["PROJ-3", "PROJ-4"])
})

test("links the parent of a card in a new tab", async () => {
  addRow("PROJ-3")

  render()

  await expect.poll(lines).toHaveLength(1)
  const link = lineElements()[0]!.querySelector("a")!
  expect(link.href).toBe(`${BASE_URL}/issue/PARENT-1`)
  expect(link.target).toBe("_blank")
  expect(lineElements()[0]!.title).toBe("Subtask of PARENT-1 Parent summary")
})

test("shows no parent on a small card, where YouTrack shows no more than the summary", async () => {
  addRow("PROJ-3")
  document.querySelector(".yt-agile-card")!.classList.add("yt-agile-card_small")

  render()

  await expect.poll(badgeLabels).toEqual(["1/4", "2 subtasks"])
  expect(lines()).toEqual([])
})

test("shows no parent on the cards of a swimlane", async () => {
  addRow("PROJ-1")
  addCard("PROJ-3", document.body)

  render()

  await expect.poll(badgeLabels).toEqual(["1/4", "2 subtasks"])
  expect(lines()).toEqual([])
})

test("adds one line to a card for its parent, directly above the fields", async () => {
  addRow("PROJ-3")
  const card = document.querySelector<HTMLElement>(".yt-agile-card")!
  card.style.width = "150px"
  const { height } = card.getBoundingClientRect()

  render()

  await expect.poll(lines).toHaveLength(1)
  expect(card.getBoundingClientRect().height).toBe(height + 20)
  const line = lineElements()[0]!
  expect(line.getBoundingClientRect().bottom).toBe(
    card.querySelector(".yt-agile-card__footer")!.getBoundingClientRect().top
  )
  expect(line.scrollWidth).toBeGreaterThan(line.clientWidth)
  expect(getComputedStyle(line).textOverflow).toBe("ellipsis")
})

test("leaves the title where it is, and adds nothing to the height of the row", async () => {
  const row = addRow()
  const title = row.querySelector(".yt-gutter-1")!
  const before = [row, title].map((element) => element.getBoundingClientRect())

  render()

  await expect.poll(badgeLabels).toHaveLength(2)
  expect(
    [row, title].map((element) => element.getBoundingClientRect())
  ).toEqual(before)
  const [progress, subtasks] = badges().map((badge) =>
    badge.getBoundingClientRect()
  )
  expect(progress!.left - title.getBoundingClientRect().right).toBe(8)
  expect(subtasks!.left - progress!.right).toBe(4)
})

test.each([
  ["", "has: {Subtask of}"],
  ["for: me or for: admin", "(for: me or for: admin) and has: {Subtask of}"]
])(
  "filters the board, which is filtered by %j, by subtasks",
  async (filter, subtasksFilter) => {
    open({ filter })
    youtrack.changeUncategorizedCards({ ...BOARD, filter }, [SUBTASK])
    addRow()

    render()

    await expect.poll(badgeLabels).toEqual(["0/1", "1 subtask"])
    const { pathname, searchParams } = new URL(filterLink()!.href)
    expect(pathname).toBe(BOARD_PATH)
    expect(searchParams.get("query")).toBe(subtasksFilter)
  }
)

test("filters no further by subtasks while the board is filtered by them", async () => {
  const filter = "has: {Subtask of}"
  open({ filter })
  youtrack.changeUncategorizedCards({ ...BOARD, filter }, [SUBTASK])
  addRow()

  render()

  await expect.poll(badgeLabels).toEqual(["0/1", "1 subtask"])
  expect(filterLink()).toBeNull()
})

test("counts again once the board is filtered", async () => {
  const filter = "for: me"
  youtrack.changeUncategorizedCards({ ...BOARD, filter }, [RESOLVED_CARD])
  addRow()
  render()
  await expect.poll(badgeLabels).toEqual(["1/4", "2 subtasks"])

  open({ filter })
  document.body.append(document.createElement("p"))

  await expect.poll(badgeLabels).toEqual(["1/1"])
})

test("keeps from YouTrack a click on the filter, which would collapse the row", async () => {
  const row = addRow()
  render()
  await expect.poll(badgeLabels).toHaveLength(2)
  document.addEventListener("click", (event) => event.preventDefault(), {
    capture: true,
    once: true
  })

  filterLink()!.click()

  expect(onYoutrackToggle).not.toHaveBeenCalled()
  row.querySelector<HTMLElement>(".yt-gutter-1")!.click()
  expect(onYoutrackToggle).toHaveBeenCalledOnce()
})

test("draws the filter as a badge without the line of a link", async () => {
  addRow()

  render()

  await expect.poll(badgeLabels).toHaveLength(2)
  expect(getComputedStyle(filterLink()!).textDecorationLine).toBe("none")
})

test("requests the uncategorized cards again every minute", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "Date"], shouldAdvanceTime: true })
  addRow("PROJ-3")
  render()
  await expect.poll(lines).toHaveLength(1)

  youtrack.changeUncategorizedCards(BOARD, [
    RESOLVED_CARD,
    { ...SUBTASK, parent: { issues: [] } }
  ])
  vi.advanceTimersByTime(REQUEST_INTERVAL_MS)

  await expect.poll(badgeLabels).toEqual(["1/2"])
  expect(lines()).toEqual([])
})

test("requests the uncategorized cards again after the token changed", async () => {
  addRow()
  render()
  await expect.poll(badgeLabels).toEqual(["1/4", "2 subtasks"])

  youtrack.changeUncategorizedCards(BOARD, [RESOLVED_CARD])
  await SettingsStore.save(
    new SavedYoutracks([{ origin: BASE_URL, youtrackToken: "second-token" }])
  )

  await expect.poll(badgeLabels).toEqual(["1/1"])
})

test.each<[FeatureId, string[], number]>([
  ["uncategorized_card_progress", ["2 subtasks"], 1],
  ["uncategorized_subtasks", ["1/4"], 1],
  ["uncategorized_card_parent", ["1/4", "2 subtasks"], 0]
])(
  "shows everything but what the feature %s is for while it is off",
  async (featureId, labels, lineCount) => {
    await FeatureSwitchesStore.save(featureId, false)
    addRow("PROJ-3")

    render()

    await expect.poll(badgeLabels).toEqual(labels)
    await expect.poll(lines).toHaveLength(lineCount)
  }
)

test("requests nothing and adds nothing while all its features are off", async () => {
  await FeatureSwitchesStore.save("uncategorized_card_progress", false)
  await FeatureSwitchesStore.save("uncategorized_subtasks", false)
  await FeatureSwitchesStore.save("uncategorized_card_parent", false)
  addRow("PROJ-3")

  render()
  await settle()

  expect(youtrack.receivedBoardRequests).toEqual([])
  expect(hosts()).toEqual([])
})

test("requests nothing while no row of uncategorized cards is on the page", async () => {
  addCard("PROJ-3", document.body)

  render()
  await settle()

  expect(youtrack.receivedBoardRequests).toEqual([])
})

test("requests nothing on a page that is no board", async () => {
  history.replaceState(null, "", "/issues")
  addRow("PROJ-3")

  render()
  await settle()

  expect(youtrack.receivedBoardRequests).toEqual([])
})

test("reports a failed request, and shows nothing", async () => {
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  open({ filter: "invalid" })
  addRow("PROJ-3")

  render()

  await vi.waitFor(() =>
    expect(reportError).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ name: "UncategorizedCardsRequestError" })
    )
  )
  expect(badgeLabels()).toEqual([])
  expect(lines()).toEqual([])
})

function render() {
  root = createRoot(document.createElement("div"))
  root.render(<YoutrackPages pageOrigin={BASE_URL} />)
}

function open({ filter }: { filter: string }) {
  const search = filter && `?${new URLSearchParams({ query: filter })}`
  history.replaceState(null, "", BOARD_PATH + search)
}

function addRow(...issueIds: string[]) {
  const row = document.createElement("div")
  row.dataset.test = "yt-agile-board-swimlane__orphan"
  row.style.font = "14px/16px sans-serif"
  row.innerHTML = `
    <div class="yt-agile-table__row-title__summary">
      <span class="yt-agile-table__row-title__summary__text" data-test-toggle>
        <rg-icon></rg-icon>
        <span class="yt-gutter-1 yt-agile-table__row-title__summary__text" style="margin-right: 8px">Uncategorized Cards</span>
      </span>
    </div>`
  row
    .querySelector("[data-test-toggle]")!
    .addEventListener("click", onYoutrackToggle)
  for (const issueId of issueIds) addCard(issueId, row)
  document.body.append(row)
  return row
}

function addCard(issueId: string, parent: Element) {
  const card = document.createElement("div")
  card.className = "yt-agile-card"
  card.dataset.test = "yt-agile-board-card"
  card.dataset.testIssueId = issueId
  card.innerHTML = `
    <div class="yt-agile-card__summary">
      <a data-test="yt-agile-board-card__id">${issueId}</a>
    </div>
    <div class="yt-agile-card__footer">First field</div>`
  parent.append(card)
}

function hosts() {
  return [...document.querySelectorAll("uncategorized-cards")]
}

function elements<Found extends Element>(selector: string) {
  return hosts().flatMap((host) => [
    ...host.shadowRoot!.querySelectorAll<Found>(selector)
  ])
}

function badges() {
  return elements<HTMLElement>(".badge")
}

function badgeLabels() {
  return badges().map(({ textContent }) => textContent)
}

function filterLink() {
  return elements<HTMLAnchorElement>(".badge a")[0] ?? null
}

function lineElements() {
  return elements<HTMLElement>(".line")
}

function lines() {
  return lineElements().map(({ textContent }) => textContent)
}

function cardOf(line: Element) {
  const host = hosts().find(({ shadowRoot }) => shadowRoot!.contains(line))
  return host!.closest<HTMLElement>(".yt-agile-card")!
}

async function settle() {
  await new Promise((resolve) => {
    setTimeout(resolve, 100)
  })
}
