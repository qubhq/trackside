import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { unload } from "swr"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { browser } from "wxt/browser"
import { fakeBrowser } from "wxt/testing/fake-browser"

import { IssueBadges } from "~/entrypoints/issue_badges.content/issue_badges"
import { SettingsStore } from "~/utils/settings/settings_store"

import { FakeYoutrack } from "../../support/fake_youtrack"

const BASE_URL = "https://first.youtrack.cloud"

const SETTINGS = { baseURL: `${BASE_URL}/`, youtrackToken: "first-token" }

const ONE_MINUTE_MS = 60_000

const CUSTOM_FIELDS = {
  "PROJ-1": [
    {
      name: "State",
      value: {
        name: "To Verify",
        color: { id: "13", background: "#FFAF0F", foreground: "#523402" }
      }
    },
    {
      name: "Priority",
      value: {
        name: "Show-stopper",
        color: { id: "20", background: "#DB3B4B", foreground: "#FFFFFF" }
      }
    }
  ],
  "PROJ-2": [
    { name: "State", value: null },
    {
      name: "Priority",
      value: {
        name: "Urgent",
        color: { id: "0", background: "#fff", foreground: "#444" }
      }
    }
  ],
  "PROJ-3": [{ name: "Assignee", value: { name: "First assignee" } }]
}

let root: Root
let youtrack: FakeYoutrack

beforeEach(async () => {
  fakeBrowser.reset()
  youtrack = new FakeYoutrack(BASE_URL, CUSTOM_FIELDS)
  vi.stubGlobal("fetch", vi.fn(youtrack.fetch))
  await SettingsStore.save(SETTINGS)
})

afterEach(async () => {
  root.unmount()
  await vi.waitFor(() =>
    expect(document.querySelector("issue-badges")).toBeNull()
  )
  unload({ revalidate: false })
  document.body.replaceChildren()
  document.body.removeAttribute("style")
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test("shows the priority, then the state, of the issue in a swimlane", async () => {
  addSwimlane("PROJ-1")

  renderBadges()

  await vi.waitFor(() =>
    expect(badgeLabels()).toEqual(["Show-stopper", "To Verify"])
  )
})

test("shows the badges in the colors of the project", async () => {
  addSwimlane("PROJ-1")

  renderBadges()

  await vi.waitFor(() =>
    expect(badgeColors()).toEqual([
      {
        background: "rgb(219, 59, 75)",
        border: "rgb(219, 59, 75)",
        foreground: "rgb(255, 255, 255)"
      },
      {
        background: "rgb(255, 175, 15)",
        border: "rgb(255, 175, 15)",
        foreground: "rgb(82, 52, 2)"
      }
    ])
  )
})

test("shows a badge whose value is without a color in the colors of the page", async () => {
  document.body.style.setProperty("--ring-content-background-color", "#010203")
  document.body.style.setProperty("--ring-borders-color", "#040506")
  document.body.style.setProperty("--ring-text-color", "#070809")
  addSwimlane("PROJ-2")

  renderBadges()

  await vi.waitFor(() =>
    expect(badgeColors()).toEqual([
      {
        background: "rgb(1, 2, 3)",
        border: "rgb(4, 5, 6)",
        foreground: "rgb(7, 8, 9)"
      }
    ])
  )
})

test("keeps the line through a resolved issue off its badges", async () => {
  addSwimlane("PROJ-1").style.textDecoration = "line-through"

  renderBadges()

  await vi.waitFor(() =>
    expect(badgeLabels()).toEqual(["Show-stopper", "To Verify"])
  )
  expect(badges().map((badge) => getComputedStyle(badge).display)).toEqual([
    "inline-block",
    "inline-block"
  ])
})

test("shows only the state of a linked issue", async () => {
  addLinkedIssue("PROJ-1")

  renderBadges()

  await vi.waitFor(() => expect(badgeLabels()).toEqual(["To Verify"]))
})

test("shows no badge for a linked issue without a state", async () => {
  addLinkedIssue("PROJ-2")
  addLinkedIssue("PROJ-1")

  renderBadges()

  await vi.waitFor(() => expect(badgeLabels()).toEqual(["To Verify"]))
  expect(requestedIssueIds()).toEqual(["PROJ-2", "PROJ-1"])
})

test("shows the badges of an issue in every swimlane that contains it", async () => {
  const reactError = vi.spyOn(console, "error")
  const issueLink = addSwimlane("PROJ-1")
  addSwimlane("PROJ-1")

  renderBadges()
  await vi.waitFor(() =>
    expect(badgeLabels()).toEqual([
      "Show-stopper",
      "To Verify",
      "Show-stopper",
      "To Verify"
    ])
  )
  issueLink.remove()

  await vi.waitFor(() =>
    expect(badgeLabels()).toEqual(["Show-stopper", "To Verify"])
  )
  expect(reactError).not.toHaveBeenCalled()
})

test("shows no badge for a field without a value", async () => {
  addSwimlane("PROJ-2")

  renderBadges()

  await vi.waitFor(() => expect(badgeLabels()).toEqual(["Urgent"]))
})

test("shows no badge for an issue without a state and a priority", async () => {
  addSwimlane("PROJ-1")
  addSwimlane("PROJ-3")

  renderBadges()

  await vi.waitFor(() =>
    expect(badgeLabels()).toEqual(["Show-stopper", "To Verify"])
  )
  expect(requestedIssueIds()).toEqual(["PROJ-1", "PROJ-3"])
})

test("requests an issue once for all of its badges", async () => {
  addSwimlane("PROJ-1")
  addLinkedIssue("PROJ-1")

  renderBadges()

  await vi.waitFor(() =>
    expect(badgeLabels()).toEqual(["Show-stopper", "To Verify", "To Verify"])
  )
  expect(requestedIssueIds()).toEqual(["PROJ-1"])
})

test.each(["baseURL", "youtrackToken"] as const)(
  "requests no issue until the %s setting is stored",
  async (name) => {
    await SettingsStore.save({ ...SETTINGS, [name]: "" })
    addSwimlane("PROJ-1")
    await renderBadgesWithStoredSettings()
    expect(fetch).not.toHaveBeenCalled()
    expect(document.querySelector("issue-badges")).toBeNull()

    await SettingsStore.save(SETTINGS)

    await vi.waitFor(() =>
      expect(badgeLabels()).toEqual(["Show-stopper", "To Verify"])
    )
  }
)

test.each(["first.youtrack.cloud", "http://first.youtrack.cloud"])(
  "requests no issue from the base URL %s",
  async (baseURL) => {
    const reportError = vi.fn()
    vi.stubGlobal("reportError", reportError)
    await SettingsStore.save({ baseURL })
    addSwimlane("PROJ-1")

    await renderBadgesWithStoredSettings()

    expect(fetch).not.toHaveBeenCalled()
    expect(reportError).not.toHaveBeenCalled()
  }
)

test("requests no issue on the page of another YouTrack", async () => {
  await SettingsStore.save({ baseURL: "https://second.youtrack.cloud" })
  addSwimlane("PROJ-1")

  await renderBadgesWithStoredSettings()

  expect(fetch).not.toHaveBeenCalled()
  expect(document.querySelector("issue-badges")).toBeNull()
})

test("requests the issue from the YouTrack of a page that was pasted as the base URL", async () => {
  await SettingsStore.save({
    baseURL: `${BASE_URL}/youtrack/agiles/1-2/current`
  })
  addSwimlane("PROJ-1")

  renderBadges()

  await vi.waitFor(() =>
    expect(badgeLabels()).toEqual(["Show-stopper", "To Verify"])
  )
})

test("requests the issue again, and shows each badge once, after the token changes", async () => {
  addSwimlane("PROJ-1")
  renderBadges()
  await vi.waitFor(() =>
    expect(badgeLabels()).toEqual(["Show-stopper", "To Verify"])
  )

  await SettingsStore.save({ ...SETTINGS, youtrackToken: "second-token" })

  await vi.waitFor(() =>
    expect(youtrack.receivedRequests).toEqual([
      { issueId: "PROJ-1", authorization: "Bearer first-token" },
      { issueId: "PROJ-1", authorization: "Bearer second-token" }
    ])
  )
  await vi.waitFor(() =>
    expect(badgeLabels()).toEqual(["Show-stopper", "To Verify"])
  )
})

test("requests no issue again when something else is stored", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "Date"], shouldAdvanceTime: true })
  const read = vi.spyOn(SettingsStore, "read")
  addSwimlane("PROJ-1")
  renderBadges()
  await vi.waitFor(() =>
    expect(badgeLabels()).toEqual(["Show-stopper", "To Verify"])
  )

  vi.advanceTimersByTime(ONE_MINUTE_MS)
  await browser.storage.sync.set({ other: "setting" })
  await vi.waitFor(() => expect(read).toHaveResolvedTimes(2))
  addSwimlane("PROJ-2")

  await vi.waitFor(() => expect(badgeLabels()).toContain("Urgent"))
  expect(requestedIssueIds()).toEqual(["PROJ-1", "PROJ-2"])
})

test.each([
  ["the page is focused", ["focus"]],
  ["the browser is online again", ["offline", "online"]]
])("requests no issue again when %s", async (_, eventTypes) => {
  vi.useFakeTimers({ toFake: ["setTimeout", "Date"], shouldAdvanceTime: true })
  addSwimlane("PROJ-1")
  renderBadges()
  await vi.waitFor(() =>
    expect(badgeLabels()).toEqual(["Show-stopper", "To Verify"])
  )

  vi.advanceTimersByTime(ONE_MINUTE_MS)
  for (const type of eventTypes) window.dispatchEvent(new Event(type))
  addSwimlane("PROJ-2")

  await vi.waitFor(() => expect(badgeLabels()).toContain("Urgent"))
  expect(requestedIssueIds()).toEqual(["PROJ-1", "PROJ-2"])
})

test("requests an issue once when its request fails", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "Date"], shouldAdvanceTime: true })
  const reportError = vi.fn()
  vi.stubGlobal("reportError", reportError)
  addSwimlane("PROJ-404")
  renderBadges()
  await vi.waitFor(() => expect(reportError).toHaveBeenCalledOnce())

  vi.advanceTimersByTime(ONE_MINUTE_MS)
  addSwimlane("PROJ-1")

  await vi.waitFor(() =>
    expect(badgeLabels()).toEqual(["Show-stopper", "To Verify"])
  )
  expect(requestedIssueIds()).toEqual(["PROJ-404", "PROJ-1"])
})

test("removes the badges after the token is cleared", async () => {
  addSwimlane("PROJ-1")
  renderBadges()
  await vi.waitFor(() =>
    expect(badgeLabels()).toEqual(["Show-stopper", "To Verify"])
  )

  await SettingsStore.save({ ...SETTINGS, youtrackToken: "" })

  await vi.waitFor(() =>
    expect(document.querySelector("issue-badges")).toBeNull()
  )
})

test("shows the badges of the issue that replaced another in a swimlane", async () => {
  const issueLink = addSwimlane("PROJ-1")
  renderBadges()
  await vi.waitFor(() =>
    expect(badgeLabels()).toEqual(["Show-stopper", "To Verify"])
  )

  issueLink.textContent = "PROJ-2"

  await vi.waitFor(() => expect(badgeLabels()).toEqual(["Urgent"]))
})

test("reports a failed request and shows the badges of the other issues", async () => {
  const reportError = vi.fn()
  vi.stubGlobal("reportError", reportError)
  addSwimlane("PROJ-404")
  addSwimlane("PROJ-1")

  renderBadges()

  await vi.waitFor(() =>
    expect(badgeLabels()).toEqual(["Show-stopper", "To Verify"])
  )
  await vi.waitFor(() => expect(reportError).toHaveBeenCalledOnce())
  expect(reportError.mock.lastCall?.[0]).toMatchObject({
    name: "IssueRequestError",
    message: "Request for issue PROJ-404 failed with status 404"
  })
})

function renderBadges() {
  root = createRoot(document.createElement("div"))
  root.render(<IssueBadges pageOrigin={BASE_URL} />)
}

async function renderBadgesWithStoredSettings() {
  const read = vi.spyOn(SettingsStore, "read")

  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  await act(async () => renderBadges())
  await act(() => vi.waitFor(() => expect(read).toHaveResolved()))
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false })
}

function addSwimlane(issueId: string) {
  const title = document.createElement("div")
  title.className = "yt-agile-table__row-title__summary"
  const issueLink = document.createElement("a")
  issueLink.className = "yt-swimlane-issue-id"
  issueLink.textContent = issueId
  title.append(issueLink)
  document.body.append(title)
  return issueLink
}

function addLinkedIssue(issueId: string) {
  const linkedTicket = document.createElement("div")
  linkedTicket.dataset.test = "linked-ticket"
  const issueLink = document.createElement("a")
  issueLink.dataset.test = "item-id-link"
  issueLink.textContent = issueId
  linkedTicket.append(issueLink)
  document.body.append(linkedTicket)
}

function badges() {
  return [...document.querySelectorAll("issue-badges")].flatMap((element) => [
    ...element.shadowRoot!.querySelectorAll("span")
  ])
}

function badgeLabels() {
  return badges().map(({ textContent }) => textContent)
}

function badgeColors() {
  return badges().map((badge) => {
    const { backgroundColor, borderColor, color } = getComputedStyle(badge)
    return {
      background: backgroundColor,
      border: borderColor,
      foreground: color
    }
  })
}

function requestedIssueIds() {
  return youtrack.receivedRequests.map(({ issueId }) => issueId)
}
