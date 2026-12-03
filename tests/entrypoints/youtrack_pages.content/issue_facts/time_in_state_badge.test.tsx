import { createRoot, type Root } from "react-dom/client"
import { unload } from "swr"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { TimeInStateBadge } from "~/entrypoints/youtrack_pages.content/issue_facts/time_in_state_badge"
import {
  type PageYoutrack,
  PageYoutrackContext
} from "~/entrypoints/youtrack_pages.content/page_youtrack_context"
import { SavedYoutracks } from "~/utils/settings/saved_youtracks"
import { SettingsStore } from "~/utils/settings/settings_store"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import type { Issue } from "~/utils/youtrack_api/types"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

import { FakeServiceWorker } from "../../../support/fake_service_worker"
import { FakeYoutrack } from "../../../support/fake_youtrack"

const BASE_URL = "https://first.youtrack.cloud"
const PAGE_BASE_URL = new BaseURL(BASE_URL)
const PAGE_YOUTRACK: PageYoutrack = {
  baseURL: PAGE_BASE_URL,
  revision: 1,
  request: (pageRequest, params) => pageRequest.send(PAGE_BASE_URL, params)
}

const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

const NOW = Date.UTC(2026, 10, 30, 12)
const CREATED_AT = NOW - 40 * DAY_MS

const ISSUE: Issue = {
  id: "PROJ-1",
  state: { name: "In Progress", color: null },
  priority: null,
  subtaskProgress: null,
  blockers: [],
  assignee: null,
  isResolved: false,
  createdAt: CREATED_AT,
  updatedAt: NOW
}

const DONE = { name: "To Verify", color: null }

let root: Root
let page: HTMLElement
let youtrack: FakeYoutrack

beforeEach(async () => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date", "setInterval"] })
  youtrack = new FakeYoutrack(BASE_URL, {})
  setStateChanges(["In Progress", NOW - 12 * DAY_MS])
  vi.stubGlobal("fetch", youtrack.fetch)
  await SettingsStore.save(
    new SavedYoutracks([{ origin: BASE_URL, youtrackToken: "first-token" }])
  )
  FakeServiceWorker.start(BASE_URL)
  page = document.createElement("div")
  document.body.append(page)
  root = createRoot(page)
})

afterEach(() => {
  root.unmount()
  unload({ revalidate: false })
  page.remove()
  vi.useRealTimers()
})

test("shows how long an issue has been in its state", async () => {
  render(ISSUE)

  await expect.poll(label).toBe("12d")
  expect(title()).toBe(`In Progress since ${longDate(NOW - 12 * DAY_MS)}`)
})

test("counts from the latest change of the state", async () => {
  setStateChanges(
    ["In Progress", NOW - 3 * DAY_MS],
    ["Open", NOW - 5 * DAY_MS],
    ["In Progress", NOW - 12 * DAY_MS]
  )

  render(ISSUE)

  await expect.poll(label).toBe("3d")
})

test("counts from the creation of an issue whose state never changed", async () => {
  setStateChanges()

  render(ISSUE)

  await expect.poll(label).toBe("40d")
})

test("keeps counting while the page stays open", async () => {
  setStateChanges(["In Progress", NOW - HOUR_MS + MINUTE_MS])
  render(ISSUE)
  await expect.poll(label).toBe("59m")

  vi.advanceTimersByTime(MINUTE_MS)

  await expect.poll(label).toBe("1h")
})

test.each<[string, Partial<Issue>]>([
  ["is resolved", { isResolved: true }],
  ["has no state", { state: null }]
])("shows and requests nothing for an issue that %s", async (_, change) => {
  render({ ...ISSUE, ...change })
  render(ISSUE)
  await expect.poll(label).toBe("12d")

  render({ ...ISSUE, ...change })

  await expect.poll(label).toBeUndefined()
  expect(youtrack.receivedHistoryRequests).toEqual(["PROJ-1"])
})

test.each([
  ["the page is focused", ["focus"]],
  ["the browser is online again", ["offline", "online"]]
])("requests nothing again when %s", async (_, eventTypes) => {
  fakeEveryTimer()
  render(ISSUE)
  await expect.poll(label).toBe("12d")
  setStateChanges(["In Progress", NOW - 5 * DAY_MS])

  await vi.advanceTimersByTimeAsync(HOUR_MS / 2)
  for (const type of eventTypes) window.dispatchEvent(new Event(type))
  await vi.advanceTimersByTimeAsync(MINUTE_MS)

  expect(youtrack.receivedHistoryRequests).toEqual(["PROJ-1"])
})

test("requests nothing again for a row that YouTrack draws again", async () => {
  fakeEveryTimer()
  render(ISSUE)
  await expect.poll(label).toBe("12d")
  root.unmount()
  await vi.advanceTimersByTimeAsync(HOUR_MS / 2)

  root = createRoot(page)
  render(ISSUE)
  await expect.poll(label).toBe("12d")
  await vi.advanceTimersByTimeAsync(MINUTE_MS)

  expect(youtrack.receivedHistoryRequests).toEqual(["PROJ-1"])
})

test("requests the history again once the issue is updated", async () => {
  render(ISSUE)
  await expect.poll(label).toBe("12d")
  setStateChanges(["In Progress", NOW - 5 * DAY_MS])

  render({ ...ISSUE, updatedAt: NOW + 1 })

  await expect.poll(label).toBe("5d")
  expect(youtrack.receivedHistoryRequests).toEqual(["PROJ-1", "PROJ-1"])
})

test("keeps the time on screen while an issue in the same state is requested again", async () => {
  render(ISSUE)
  await expect.poll(label).toBe("12d")
  const fetchAgain = vi.fn(() => Promise.withResolvers<Response>().promise)
  vi.stubGlobal("fetch", fetchAgain)

  render({ ...ISSUE, updatedAt: NOW + 1 })
  await vi.waitFor(() => expect(fetchAgain).toHaveBeenCalledOnce())
  await settle()

  expect(label()).toBe("12d")
})

test("requests the history again after the settings change", async () => {
  render(ISSUE)
  await expect.poll(label).toBe("12d")

  render(ISSUE, { ...PAGE_YOUTRACK, revision: 2 })

  await vi.waitFor(() =>
    expect(youtrack.receivedHistoryRequests).toEqual(["PROJ-1", "PROJ-1"])
  )
})

test("shows no time of the state that the issue had before", async () => {
  render(ISSUE)
  await expect.poll(label).toBe("12d")
  const nextResponse = Promise.withResolvers<Response>()
  vi.stubGlobal("fetch", () => nextResponse.promise)

  render({ ...ISSUE, state: DONE, updatedAt: NOW + 1 })

  await expect.poll(label).toBeUndefined()
})

test("shows no time when the history is of another state than the issue", async () => {
  const latestStateChange = vi.spyOn(
    YoutrackClient.prototype,
    "latestStateChange"
  )
  setStateChanges(["To Verify", NOW - DAY_MS])

  render(ISSUE)
  await vi.waitFor(() => expect(latestStateChange).toHaveResolved())
  await settle()

  expect(label()).toBeUndefined()
})

test("reports a history that cannot be requested, and shows no time", async () => {
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  vi.stubGlobal("fetch", async () => new Response(null, { status: 500 }))

  render(ISSUE)

  await vi.waitFor(() =>
    expect(reportError).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ name: "StateHistoryRequestError" })
    )
  )
  expect(label()).toBeUndefined()
})

test("requests a history once when its request fails", async () => {
  fakeEveryTimer()
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  const fetchHistory = vi.fn(async () => new Response(null, { status: 500 }))
  vi.stubGlobal("fetch", fetchHistory)

  render(ISSUE)
  await vi.waitFor(() => expect(reportError).toHaveBeenCalledOnce())
  await vi.advanceTimersByTimeAsync(HOUR_MS / 2)

  expect(fetchHistory).toHaveBeenCalledOnce()
})

function fakeEveryTimer() {
  vi.useFakeTimers({
    now: NOW,
    toFake: ["Date", "setInterval", "setTimeout"],
    shouldAdvanceTime: true
  })
}

function render(issue: Issue, pageYoutrack = PAGE_YOUTRACK) {
  root.render(
    <PageYoutrackContext value={pageYoutrack}>
      <TimeInStateBadge issue={issue} />
    </PageYoutrackContext>
  )
}

function setStateChanges(...stateChanges: [string, number][]) {
  youtrack.changeIssue("PROJ-1", {
    customFields: [],
    activities: stateChanges.map(([name, timestamp]) => ({
      timestamp,
      field: { name: "State" },
      added: [{ name }]
    }))
  })
}

function badge() {
  return page.querySelector<HTMLElement>(".badge")
}

function label() {
  return badge()?.textContent
}

function title() {
  return badge()?.title
}

function longDate(timestamp: number) {
  return new Date(timestamp).toLocaleDateString(undefined, {
    dateStyle: "long"
  })
}

async function settle() {
  await new Promise((resolve) => {
    setTimeout(resolve, 100)
  })
}
