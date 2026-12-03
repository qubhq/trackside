import { createRoot, type Root } from "react-dom/client"
import { unload } from "swr"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"

import { YoutrackPages } from "~/entrypoints/youtrack_pages.content/youtrack_pages"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { SavedYoutracks } from "~/utils/settings/saved_youtracks"
import { SettingsStore } from "~/utils/settings/settings_store"

import { FakeServiceWorker } from "../../../support/fake_service_worker"
import { FakeYoutrack } from "../../../support/fake_youtrack"

const BASE_URL = "https://first.youtrack.cloud"

const RESOLVED_AT = Date.UTC(2026, 0, 1)

const PARENT = {
  customFields: [{ name: "State", value: { name: "Open", color: null } }],
  subtasks: {
    issues: [
      { idReadable: "PROJ-6", summary: "Short summary", resolved: RESOLVED_AT },
      {
        idReadable: "PROJ-7",
        summary: "A summary that is long, longer than a label",
        resolved: null
      },
      { idReadable: "PROJ-8", summary: null, resolved: RESOLVED_AT }
    ]
  }
}

const LABELS = [
  "PROJ-6: Short summary",
  "PROJ-7: A summary that is long,...",
  "PROJ-8"
]

let root: Root
let youtrack: FakeYoutrack

beforeEach(async () => {
  youtrack = new FakeYoutrack(BASE_URL, { "PROJ-4": PARENT })
  vi.stubGlobal("fetch", youtrack.fetch)
  await SettingsStore.save(
    new SavedYoutracks([{ origin: BASE_URL, youtrackToken: "first-token" }])
  )
  FakeServiceWorker.start(BASE_URL)
  await FeatureSwitchesStore.save("swimlane_time_in_state", false)
})

afterEach(async () => {
  root.unmount()
  await vi.waitFor(() =>
    expect(document.querySelector("issue-facts")).toBeNull()
  )
  unload({ revalidate: false })
  document.body.replaceChildren()
})

test("shows how many subtasks are resolved, with the icon of YouTrack", async () => {
  addSwimlane()

  renderBadges()

  await expect.poll(() => trigger()?.textContent.trim()).toBe("2/3")
  expect(trigger()!.title).toBe("Subtasks")
  expect(trigger()!.ariaLabel).toBe("Subtasks")
  expect(trigger()!.querySelector("svg")).not.toBeNull()
})

test("requests the subtasks only once their list is opened", async () => {
  addSwimlane()
  renderBadges()
  await expect.poll(trigger).not.toBeNull()
  expect(requestedIssueIds()).toEqual(["PROJ-4"])

  trigger()!.click()

  await expect.poll(itemLabels).toEqual(LABELS)
  expect(requestedIssueIds()).toEqual(["PROJ-4", "PROJ-4"])
})

test("names each subtask by its id and summary, shortened as YouTrack does", async () => {
  addSwimlane()
  renderBadges()

  await openList()

  expect(itemLabels()).toEqual(LABELS)
  expect(itemTitles()).toEqual([
    "Short summary",
    "A summary that is long, longer than a label",
    "PROJ-8"
  ])
})

test("crosses out the resolved subtasks", async () => {
  addSwimlane()
  renderBadges()

  await openList()

  expect(
    items().map((item) => getComputedStyle(item).textDecorationLine)
  ).toEqual(["line-through", "none", "line-through"])
})

test("keeps only the subtasks that match what is typed", async () => {
  addSwimlane()
  renderBadges()
  await openList()

  await userEvent.keyboard("long")

  await expect.poll(itemLabels).toEqual([LABELS[1]])
})

test("keeps the keys that are typed in the list from the page", async () => {
  const onPageKey = vi.fn()
  document.addEventListener("keydown", onPageKey)
  addSwimlane()
  renderBadges()
  await openList()

  await userEvent.keyboard("long{ArrowDown}{Escape}")

  await expect.poll(popup).toBeNull()
  expect(onPageKey).not.toHaveBeenCalled()
  document.removeEventListener("keydown", onPageKey)
})

test("opens the subtask whose card is on the board as YouTrack does", async () => {
  const onCardOpen = vi.fn()
  addCard("PROJ-6").addEventListener("dblclick", onCardOpen)
  const open = vi.spyOn(window, "open").mockReturnValue(null)
  addSwimlane()
  renderBadges()
  await openList()

  await userEvent.click(items()[0]!)

  expect(onCardOpen).toHaveBeenCalledOnce()
  expect(open).not.toHaveBeenCalled()
})

test("opens the page of a subtask whose card is not on the board", async () => {
  addCard("PROJ-6")
  const open = vi.spyOn(window, "open").mockReturnValue(null)
  addSwimlane()
  renderBadges()
  await openList()

  await userEvent.keyboard("PROJ-7{Enter}")

  await vi.waitFor(() =>
    expect(open).toHaveBeenCalledWith(
      new URL(`${BASE_URL}/issue/PROJ-7`),
      "_self"
    )
  )
})

test("keeps the clicks on the subtasks from the swimlane", async () => {
  const onTitleClick = vi.fn()
  addSwimlane().addEventListener("click", onTitleClick)
  renderBadges()
  await expect.poll(trigger).not.toBeNull()

  trigger()!.click()
  await expect.poll(itemLabels).toEqual(LABELS)
  filter().click()

  expect(onTitleClick).not.toHaveBeenCalled()
})

test("says that the subtasks could not be loaded, and reports why", async () => {
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  addSwimlane()
  renderBadges()
  await expect.poll(trigger).not.toBeNull()
  youtrack.deleteIssue("PROJ-4")

  trigger()!.click()

  await expect
    .poll(() => popup()?.textContent)
    .toContain("The subtasks could not be loaded. Try again.")
  expect(loader()).toBeNull()
  expect(reportError).toHaveBeenCalledOnce()
})

test("spins the loader while the subtasks load", async () => {
  addSwimlane()
  renderBadges()
  await expect.poll(trigger).not.toBeNull()
  vi.stubGlobal("fetch", () => Promise.withResolvers<Response>().promise)

  trigger()!.click()

  await expect.poll(loader).not.toBeNull()
  expect(loader()!.getAnimations()).not.toEqual([])
})

test("opens the list over the page, below the subtasks, without moving the swimlane", async () => {
  const title = addSwimlane()
  renderBadges()
  await expect.poll(trigger).not.toBeNull()
  const titleHeight = title.getBoundingClientRect().height

  await openList()

  expect(title.getBoundingClientRect().height).toBe(titleHeight)
  expect(popup()!.getBoundingClientRect().top).toBeGreaterThan(
    trigger()!.getBoundingClientRect().bottom
  )
})

test("opens the list above the subtasks when there is no room below", async () => {
  const title = addSwimlane()
  title.style.cssText = "position: fixed; bottom: 0"
  renderBadges()

  await openList()

  expect(popup()!.getBoundingClientRect().bottom).toBeLessThan(
    trigger()!.getBoundingClientRect().top
  )
})

test.each([
  ["a swimlane", addSwimlane],
  ["a linked issue at the end of the page", addLinkedIssue]
])(
  "spreads each subtask over the width of its list in %s, every time it opens",
  async (_, addRow) => {
    addRow()
    renderBadges()
    await openList()
    expect(itemContainerWidths()).toEqual(LABELS.map(() => listWidth()))

    await userEvent.keyboard("{Escape}")
    await expect.poll(popup).toBeNull()
    await openList()

    expect(itemContainerWidths()).toEqual(LABELS.map(() => listWidth()))
  }
)

test("draws the subtask progress and its list in the text of YouTrack's, not in the bold title of the swimlane", async () => {
  const title = addSwimlane()
  title.style.cssText = "font-weight: bold; cursor: pointer"
  renderBadges()

  await openList()

  const label = elementsInHosts("[data-test=ring-list-item-label]")[0]!
  expect(getComputedStyle(trigger()!).fontWeight).toBe("400")
  expect(getComputedStyle(label).fontWeight).toBe("400")
  expect(getComputedStyle(popup()!).cursor).toBe("auto")
})

function renderBadges() {
  root = createRoot(document.createElement("div"))
  root.render(<YoutrackPages pageOrigin={BASE_URL} />)
}

async function openList() {
  await expect.poll(trigger).not.toBeNull()
  trigger()!.click()
  await expect.poll(itemLabels).toEqual(LABELS)
}

function addSwimlane() {
  const title = document.createElement("div")
  title.className = "yt-agile-table__row-title__summary"
  const issueLink = document.createElement("a")
  issueLink.className = "yt-swimlane-issue-id"
  issueLink.textContent = "PROJ-4"
  const issue = document.createElement("span")
  issue.append("First summary ", issueLink)
  title.append(issue)
  document.body.append(title)
  return title
}

function addLinkedIssue() {
  const linkedTicket = document.createElement("div")
  linkedTicket.dataset.test = "linked-ticket"
  linkedTicket.style.display = "flex"
  const issue = document.createElement("div")
  issue.dataset.test = "issue-item"
  const issueLink = document.createElement("a")
  issueLink.dataset.test = "item-id-link"
  issueLink.textContent = "PROJ-4"
  issue.append(issueLink, " First summary")
  linkedTicket.append(issue)
  document.body.append(linkedTicket)
  return linkedTicket
}

function addCard(issueId: string) {
  const card = document.createElement("div")
  card.dataset.test = "yt-agile-board-card"
  const id = document.createElement("a")
  id.dataset.test = "yt-agile-board-card__id"
  id.textContent = issueId
  card.append(id)
  document.body.append(card)
  return card
}

function trigger() {
  return (
    elementsInHosts<HTMLButtonElement>("[data-test~=ring-select__focus]")[0] ??
    null
  )
}

function popup() {
  return elementsInHosts<HTMLElement>("[data-test~=ring-popup]")[0] ?? null
}

function filter() {
  return elementsInHosts<HTMLInputElement>(
    "[data-test~=ring-select-popup-filter] input"
  )[0]!
}

function loader() {
  return elementsInHosts("[data-test~=ring-loader-inline]")[0] ?? null
}

function items() {
  return elementsInHosts<HTMLElement>("[data-test~=ring-list-item] > button")
}

function listWidth() {
  return popup()!.getBoundingClientRect().width
}

function itemContainerWidths() {
  return elementsInHosts("[data-test~=ring-list-item]").map(
    (itemContainer) => itemContainer.getBoundingClientRect().width
  )
}

function itemLabels() {
  return elementsInHosts("[data-test=ring-list-item-label]").map(
    ({ textContent }) => textContent
  )
}

function itemTitles() {
  return elementsInHosts<HTMLElement>("[data-test=ring-list-item-label]").map(
    ({ title }) => title
  )
}

function elementsInHosts<Found extends Element>(selector: string) {
  return [...document.querySelectorAll("issue-facts")].flatMap((host) => [
    ...host.shadowRoot!.querySelectorAll<Found>(selector)
  ])
}

function requestedIssueIds() {
  return youtrack.receivedRequests.map(({ issueId }) => issueId)
}
