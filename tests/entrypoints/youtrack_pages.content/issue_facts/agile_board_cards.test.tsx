import { createRoot, type Root } from "react-dom/client"
import { unload } from "swr"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { YoutrackPages } from "~/entrypoints/youtrack_pages.content/youtrack_pages"
import type { FeatureId } from "~/utils/features/feature_groups"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { SavedYoutracks } from "~/utils/settings/saved_youtracks"
import { SettingsStore } from "~/utils/settings/settings_store"

import { FakeServiceWorker } from "../../../support/fake_service_worker"
import { FakeYoutrack } from "../../../support/fake_youtrack"

import "@jetbrains/ring-ui-built/components/style.css"

const BASE_URL = "https://first.youtrack.cloud"
const DAY_MS = 24 * 60 * 60_000
const TWELVE_DAYS_AGO = Date.now() - 12 * DAY_MS
const OPEN = [{ name: "State", value: { name: "Open", color: null } }]
const DEPENDENCY = {
  direction: "INWARD",
  linkType: { targetToSource: "depends on" },
  issues: [{ idReadable: "PROJ-9", summary: "First summary", resolved: null }]
}

const ISSUES = {
  "PROJ-1": { customFields: OPEN, created: TWELVE_DAYS_AGO },
  "PROJ-2": {
    customFields: OPEN,
    created: TWELVE_DAYS_AGO,
    links: [DEPENDENCY]
  },
  "PROJ-3": { customFields: OPEN, resolved: TWELVE_DAYS_AGO }
}

let root: Root
let youtrack: FakeYoutrack

beforeEach(async () => {
  youtrack = new FakeYoutrack(BASE_URL, ISSUES)
  vi.stubGlobal("fetch", youtrack.fetch)
  await SettingsStore.save(
    new SavedYoutracks([{ origin: BASE_URL, youtrackToken: "first-token" }])
  )
  FakeServiceWorker.start(BASE_URL)
  document.body.style.setProperty("--ring-unit", "8px")
})

afterEach(async () => {
  root.unmount()
  await vi.waitFor(() =>
    expect(document.querySelector("issue-facts")).toBeNull()
  )
  unload({ revalidate: false })
  document.body.replaceChildren()
  document.body.removeAttribute("style")
})

test("shows on a card how long its issue has been in its state, and that it is blocked", async () => {
  addCard("PROJ-2")

  render()

  await expect.poll(badgeLabels).toEqual(["12d", "Blocked"])
  expect(badges().at(-1)?.title).toBe("Depends on PROJ-9 First summary")
})

test.each<[FeatureId, string[]]>([
  ["card_time_in_state", ["Blocked"]],
  ["card_blocked", ["12d"]]
])(
  "shows every badge of a card but the one whose feature %s is off",
  async (featureId, labels) => {
    await FeatureSwitchesStore.save(featureId, false)
    addCard("PROJ-2")

    render()

    await expect.poll(badgeLabels).toEqual(labels)
  }
)

test("requests no issue while both features are off", async () => {
  await FeatureSwitchesStore.save("card_time_in_state", false)
  await FeatureSwitchesStore.save("card_blocked", false)
  addCard("PROJ-2")
  addSwimlane("PROJ-1")

  render()

  await expect.poll(badgeLabels).toEqual(["Open", "12d"])
  expect(requestedIssueIds()).toEqual(["PROJ-1"])
})

test("requests nothing for a card whose issue is resolved", async () => {
  addCard("PROJ-3", { isResolved: true })
  addCard("PROJ-1")

  render()

  await expect.poll(badgeLabels).toEqual(["12d"])
  expect(requestedIssueIds()).toEqual(["PROJ-1"])
})

test("adds nothing to a small card, as YouTrack does there", async () => {
  addCard("PROJ-2", { size: "small" })
  addCard("PROJ-1", { size: "xlarge" })

  render()

  await expect.poll(badgeLabels).toEqual(["12d"])
  expect(requestedIssueIds()).toEqual(["PROJ-1"])
})

test("requests only the issues of the cards in view, and of others once they are", async () => {
  addCard("PROJ-1")
  const distance = document.createElement("div")
  distance.style.height = "400vh"
  document.body.append(distance)
  const card = addCard("PROJ-2")

  render()
  await expect.poll(badgeLabels).toEqual(["12d"])
  expect(requestedIssueIds()).toEqual(["PROJ-1"])

  card.scrollIntoView()

  await expect.poll(badgeLabels).toEqual(["12d", "Blocked"])
  expect(requestedIssueIds()).toEqual(["PROJ-1", "PROJ-2"])
})

test("shows its badges after the summary, 8 pixels apart from it", async () => {
  const card = addCard("PROJ-2")
  const summary = card.querySelector(".summary")!
  const before = summary.getBoundingClientRect()

  render()

  await expect.poll(badgeLabels).toEqual(["12d", "Blocked"])
  expect(summary.getBoundingClientRect()).toEqual(before)
  const [time, blocked] = badges().map((badge) => badge.getBoundingClientRect())
  expect(time!.left - before.right).toBe(8)
  expect(blocked!.left - time!.right).toBe(4)
})

test("breaks the line before its badges without indenting them", async () => {
  const card = addCard("PROJ-1")
  const summary = card.querySelector(".summary")!
  card.style.width = `${Math.ceil(summary.getBoundingClientRect().right - card.getBoundingClientRect().left) + 8}px`

  render()

  await expect.poll(badgeLabels).toEqual(["12d"])
  const badge = badges()[0]!.getBoundingClientRect()
  expect(badge.top).toBeGreaterThan(summary.getBoundingClientRect().top)
  expect(badge.left).toBe(card.getBoundingClientRect().left)
})

test("adds nothing to the height of a card whose last line has room for its badges", async () => {
  const card = addCard("PROJ-2")
  const { height } = card.getBoundingClientRect()

  render()

  await expect.poll(badgeLabels).toEqual(["12d", "Blocked"])
  expect(card.getBoundingClientRect().height).toBe(height)
})

test("shows the badges of a card again that YouTrack moved to another column", async () => {
  const card = addCard("PROJ-1")
  render()
  await expect.poll(badgeLabels).toEqual(["12d"])

  card.remove()
  addCard("PROJ-1")

  await expect.poll(badgeLabels).toEqual(["12d"])
})

function render() {
  root = createRoot(document.createElement("div"))
  root.render(<YoutrackPages pageOrigin={BASE_URL} />)
}

type CardOptions = { isResolved?: boolean; size?: string }

function addCard(
  issueId: string,
  { isResolved = false, size = "middle" }: CardOptions = {}
) {
  const card = document.createElement("div")
  card.className = `yt-agile-card yt-agile-card_${size}`
  card.dataset.test = "yt-agile-board-card"
  card.style.cssText = "width: 400px; font: 14px/20px sans-serif"
  card.innerHTML = `
    <div class="yt-agile-card__summary">
      <a data-test="yt-agile-board-card__id" class="${isResolved ? "yt-issue-id_resolved" : ""}">${issueId}</a>
      <span class="summary">First summary</span>
      <!---->
    </div>
    <div class="yt-agile-card__footer">First field</div>`
  document.body.append(card)
  return card
}

function addSwimlane(issueId: string) {
  const title = document.createElement("div")
  title.className = "yt-agile-table__row-title__summary"
  title.innerHTML = `<span><a class="yt-swimlane-issue-id">${issueId}</a></span>`
  document.body.append(title)
}

function badges() {
  return [...document.querySelectorAll("issue-facts")].flatMap((host) => [
    ...host.shadowRoot!.querySelectorAll<HTMLElement>(".badge")
  ])
}

function badgeLabels() {
  return badges().map(({ textContent }) => textContent)
}

function requestedIssueIds() {
  return youtrack.receivedRequests.map(({ issueId }) => issueId)
}
