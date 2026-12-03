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

const BASE_URL = "https://first.youtrack.cloud"
const DAY_MS = 24 * 60 * 60_000
const CREATED_AT = Date.now() - 12 * DAY_MS
const RESOLVED_AT = Date.UTC(2026, 0, 1)

const STATE = { name: "State", value: { name: "In Progress", color: null } }
const SUBTASKS = {
  issues: [{ resolved: RESOLVED_AT }, { resolved: null }]
}

const ISSUES = {
  "PROJ-1": {
    customFields: [STATE],
    created: CREATED_AT,
    subtasks: SUBTASKS,
    links: dependsOn(
      { idReadable: "PROJ-2", summary: "Second summary", resolved: null },
      { idReadable: "PROJ-3", summary: null, resolved: null }
    )
  },
  "PROJ-2": { customFields: [STATE], created: CREATED_AT },
  "PROJ-4": {
    customFields: [STATE],
    created: CREATED_AT,
    resolved: RESOLVED_AT,
    subtasks: SUBTASKS
  }
}

const address = location.href

let root: Root
let youtrack: FakeYoutrack

beforeEach(async () => {
  youtrack = new FakeYoutrack(BASE_URL, ISSUES)
  vi.stubGlobal("fetch", youtrack.fetch)
  await SettingsStore.save(
    new SavedYoutracks([{ origin: BASE_URL, youtrackToken: "first-token" }])
  )
  FakeServiceWorker.start(BASE_URL)
})

afterEach(async () => {
  root.unmount()
  await vi.waitFor(() => expect(hosts()).toEqual([]))
  unload({ revalidate: false })
  document.body.replaceChildren()
  document.body.removeAttribute("style")
  history.replaceState(null, "", address)
})

test("says how long an issue has been in its state, and what blocks it, after who updated it", async () => {
  const line = addInfoLine()

  open("/issue/PROJ-1/First-summary")

  await expect
    .poll(sentences)
    .toEqual(["In Progress for 12 days", "Blocked by PROJ-2, PROJ-3"])
  expect(line.lastElementChild).toBe(hosts()[0])
})

test("says since when an issue is in its state in the title of the sentence", async () => {
  addInfoLine()

  open("/issue/PROJ-2")

  await expect.poll(sentences).toEqual(["In Progress for 12 days"])
  const date = new Date(CREATED_AT).toLocaleDateString(undefined, {
    dateStyle: "long"
  })
  expect(elements<HTMLElement>(".sentence")[0]?.title).toBe(
    `In Progress since ${date}`
  )
})

test("links every blocker to its page, with its summary as the title", async () => {
  addInfoLine()

  open("/issue/PROJ-1")

  await expect.poll(() => elements("a")).toHaveLength(2)
  expect(
    elements<HTMLAnchorElement>("a").map(({ href, title }) => [href, title])
  ).toEqual([
    [`${BASE_URL}/issue/PROJ-2`, "Second summary"],
    [`${BASE_URL}/issue/PROJ-3`, ""]
  ])
})

test("shows the red icon of Ring UI before what blocks an issue", async () => {
  setPageProperty("--ring-error-color", "#010203")
  addInfoLine()

  open("/issue/PROJ-1")

  await expect.poll(sentences).toHaveLength(2)
  const [time, blocked] = elements<HTMLElement>(".sentence")
  expect(time?.querySelector("svg")).toBeNull()
  expect(blocked?.firstElementChild?.querySelector("svg")).not.toBeNull()
  expect(
    getComputedStyle(blocked!.querySelector("[data-test~=ring-icon]")!).color
  ).toBe("rgb(1, 2, 3)")
})

test("says nothing of a resolved issue", async () => {
  addInfoLine()
  addLinksTitle("Parent for", 2)

  open("/issue/PROJ-4")

  await expect.poll(subtaskCounts).toEqual(["(1 resolved)"])
  expect(sentences()).toEqual([])
  expect(youtrack.receivedHistoryRequests).toEqual([])
})

test("says how many subtasks are resolved after their count", async () => {
  const title = addLinksTitle("Parent for", 2)

  open("/issue/PROJ-1")

  await expect.poll(subtaskCounts).toEqual(["(1 resolved)"])
  expect(title.lastElementChild).toBe(hosts()[0])
})

test("says it only at the title of the subtasks", async () => {
  addLinksTitle("Relates to", 5)
  addLinksTitle("Parent for", 2)
  addLinksTitle("Subtask of", 1)

  open("/issue/PROJ-1")

  await expect.poll(subtaskCounts).toEqual(["(1 resolved)"])
})

test("says nothing of an issue without subtasks at the title of the subtasks", async () => {
  addInfoLine()
  addLinksTitle("Parent for", 0)

  open("/issue/PROJ-2")

  await expect.poll(sentences).toEqual(["In Progress for 12 days"])
  expect(subtaskCounts()).toEqual([])
})

test("shows the facts of the issue that replaced another on the page", async () => {
  const line = addInfoLine()
  open("/issue/PROJ-2")
  await expect.poll(sentences).toEqual(["In Progress for 12 days"])

  history.replaceState(null, "", "/issue/PROJ-1")
  line.append(document.createElement("i"))

  await expect.poll(sentences).toHaveLength(2)
})

test.each([
  ["pop-up over a board", "/agiles/1-2/current?issue=PROJ-1"],
  ["preview beside a list", "/issues?q=words&preview=PROJ-1"],
  ["view whose address has no issue", "/whiteboards/1-2"]
])("shows the facts of an issue in a %s", async (_, path) => {
  const view = addView("PROJ-1")

  open(path)

  await expect
    .poll(sentences)
    .toEqual(["In Progress for 12 days", "Blocked by PROJ-2, PROJ-3"])
  expect(subtaskCounts()).toEqual(["(1 resolved)"])
  expect(hosts().map((host) => view.contains(host))).toEqual([true, true])
})

test("shows the facts of an issue in a pop-up that has its issue only in the address", async () => {
  addInfoLine()
  addLinksTitle("Parent for", 2)

  open("/agiles/1-2/current?issue=PROJ-1")

  await expect.poll(sentences).toHaveLength(2)
  expect(subtaskCounts()).toEqual(["(1 resolved)"])
})

test("shows in each of two views the facts of its own issue", async () => {
  const page = addView(null)
  const popUp = addView("PROJ-1")

  open("/issue/PROJ-2")

  await expect.poll(() => sentencesIn(popUp)).toHaveLength(2)
  expect(sentencesIn(page)).toEqual(["In Progress for 12 days"])
  expect(subtaskCounts()).toEqual(["(1 resolved)"])
})

test("shows the facts of the issue that replaced another in a pop-up", async () => {
  const view = addView("PROJ-2")
  open("/agiles/1-2/current?issue=PROJ-2")
  await expect.poll(sentences).toEqual(["In Progress for 12 days"])

  const link = view.querySelector<HTMLAnchorElement>(".id a")!
  link.href = "issue/PROJ-1/First-summary"
  link.firstChild!.nodeValue = "PROJ-1"

  await expect.poll(sentences).toHaveLength(2)
})

test("takes no other link in the line for the issue", async () => {
  const view = addView("PROJ-1")
  const reporter = document.createElement("a")
  reporter.href = "users/first-1"
  const addressless = document.createElement("a")
  view.querySelector(".id")!.before(reporter, addressless)

  open("/issue/PROJ-2")

  await expect.poll(sentences).toHaveLength(2)
})

test("requests nothing at an address without an issue", async () => {
  addInfoLine()
  addLinksTitle("Parent for", 2)
  const read = vi.spyOn(FeatureSwitchesStore, "read")

  open("/newIssue")

  await vi.waitFor(() => expect(read).toHaveResolved())
  await settle()
  expect(hosts()).toEqual([])
  expect(youtrack.receivedRequests).toEqual([])
})

test("requests an issue and its history once for both spots", async () => {
  addInfoLine()
  addLinksTitle("Parent for", 2)

  open("/issue/PROJ-1")

  await expect.poll(subtaskCounts).toEqual(["(1 resolved)"])
  await expect.poll(sentences).toHaveLength(2)
  expect(youtrack.receivedRequests.map(({ issueId }) => issueId)).toEqual([
    "PROJ-1"
  ])
  expect(youtrack.receivedHistoryRequests).toEqual(["PROJ-1"])
})

test.each<[FeatureId, string[], string[]]>([
  ["issue_time_in_state", ["Blocked by PROJ-2, PROJ-3"], ["(1 resolved)"]],
  ["issue_blocked", ["In Progress for 12 days"], ["(1 resolved)"]],
  [
    "issue_subtask_progress",
    ["In Progress for 12 days", "Blocked by PROJ-2, PROJ-3"],
    []
  ]
])(
  "shows every fact of an issue but the one whose feature %s is off",
  async (featureId, expectedSentences, expectedCounts) => {
    await FeatureSwitchesStore.save(featureId, false)
    addInfoLine()
    addLinksTitle("Parent for", 2)

    open("/issue/PROJ-1")

    await expect.poll(sentences).toEqual(expectedSentences)
    await expect.poll(subtaskCounts).toEqual(expectedCounts)
  }
)

test("keeps its sentences together when the line wraps, 16 pixels apart", async () => {
  setPageProperty("--ring-unit", "8px")
  const line = addInfoLine()
  line.style.width = "400px"

  open("/issue/PROJ-1")

  await expect.poll(sentences).toHaveLength(2)
  const [time, blocked] = elements(".sentence").map((sentence) =>
    sentence.getBoundingClientRect()
  )
  const updated = line.children[1]!.getBoundingClientRect()
  expect(time!.top).toBeGreaterThanOrEqual(updated.bottom - 1)
  expect(blocked!.left - time!.right).toBe(16)
  expect(Math.abs(blocked!.top - time!.top)).toBeLessThan(1)
})

test("adds nothing to the height of a line or of a title", async () => {
  const line = addInfoLine()
  const title = addLinksTitle("Parent for", 2)
  const heights = () =>
    [line, title].map((element) => element.getBoundingClientRect().height)
  const before = heights()

  open("/issue/PROJ-1")

  await expect.poll(subtaskCounts).toEqual(["(1 resolved)"])
  await expect.poll(sentences).toHaveLength(2)
  expect(heights()).toEqual(before)
})

test("writes the count of resolved subtasks on the line of the count of YouTrack", async () => {
  setPageProperty("--ring-line-height", "20px")
  const title = addLinksTitle("Parent for", 2)
  title.style.font = "14px sans-serif"

  open("/issue/PROJ-1")

  await expect.poll(subtaskCounts).toEqual(["(1 resolved)"])
  const host = title.querySelector("issue-facts")!
  expect(baseline(host.shadowRoot!.firstElementChild!)).toBe(
    baseline(host.previousElementSibling!)
  )
})

test("shows no fact above what covers it", async () => {
  addInfoLine().style.width = "100%"
  const cover = document.createElement("div")
  cover.style.cssText = "position: sticky; height: 100px; margin-top: -100px"
  document.body.append(cover)

  open("/issue/PROJ-1")

  await expect.poll(sentences).toHaveLength(2)
  const covering = elements(".sentence, .sentence *").map((element) => {
    const { left, right, top, bottom } = element.getBoundingClientRect()
    return document.elementFromPoint((left + right) / 2, (top + bottom) / 2)
  })
  expect(new Set(covering)).toEqual(new Set([cover]))
})

function open(path: string) {
  history.replaceState(null, "", path)
  root = createRoot(document.createElement("div"))
  root.render(<YoutrackPages pageOrigin={BASE_URL} />)
}

function addInfoLine() {
  const line = document.createElement("div")
  line.style.cssText =
    "display: flex; flex-wrap: wrap; gap: 0 16px; width: 1200px; font: 14px/20px sans-serif"
  for (const name of ["reporter-info", "updater-info"]) {
    const info = document.createElement("div")
    info.dataset.test = name
    info.textContent = "Updated by First User 3 months ago"
    line.append(info)
  }
  document.body.append(line)
  return line
}

function addView(issueId: string | null) {
  const view = document.createElement("article")
  const line = addInfoLine()
  if (issueId) {
    const id = document.createElement("div")
    id.className = "id"
    id.innerHTML = `<button>Copy</button><a href="issue/${issueId}/First-summary">${issueId}</a>`
    line.prepend(id)
  }
  const body = document.createElement("div")
  body.append(addLinksTitle("Parent for", 2).parentElement!)
  view.append(line, body)
  document.body.append(view)
  return view
}

function addLinksTitle(linkName: string, count: number) {
  const titles = document.createElement("div")
  titles.dataset.test = "tab-titles"
  const title = document.createElement("button")
  title.style.cssText =
    "display: flex; gap: 4px; padding: 0; border: 0; font: 14px/20px sans-serif"
  for (const text of [linkName, String(count)]) {
    const part = document.createElement("span")
    part.textContent = text
    title.append(part)
  }
  titles.append(title)
  document.body.append(titles)
  return title
}

function dependsOn(...issues: object[]) {
  const linkType = { targetToSource: "depends on" }
  return [{ direction: "INWARD", linkType, issues }]
}

function hosts() {
  return [...document.querySelectorAll("issue-facts")]
}

function elements<Found extends Element>(selector: string) {
  return hosts().flatMap((host) => [
    ...host.shadowRoot!.querySelectorAll<Found>(selector)
  ])
}

function sentences() {
  return elements(".sentence").map(({ textContent }) => textContent)
}

function sentencesIn(view: Element) {
  return [...view.querySelectorAll("issue-facts")].flatMap((host) =>
    [...host.shadowRoot!.querySelectorAll(".sentence")].map(
      ({ textContent }) => textContent
    )
  )
}

function subtaskCounts() {
  return hosts()
    .filter((host) => host.closest("button"))
    .flatMap((host) =>
      [...host.shadowRoot!.children].map(({ textContent }) => textContent)
    )
}

function baseline(element: Element) {
  const marker = document.createElement("span")
  marker.style.cssText = "display: inline-block; height: 0"
  element.append(marker)
  const { bottom } = marker.getBoundingClientRect()
  marker.remove()
  return bottom
}

function setPageProperty(name: string, value: string) {
  document.body.style.setProperty(name, value)
}

async function settle() {
  await new Promise((resolve) => {
    setTimeout(resolve, 100)
  })
}
