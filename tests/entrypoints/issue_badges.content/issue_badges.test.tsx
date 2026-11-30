import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { unload } from "swr"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { browser } from "wxt/browser"

import { REQUEST_INTERVAL_MS } from "~/entrypoints/issue_badges.content/hosted_issues"
import { IssueBadges } from "~/entrypoints/issue_badges.content/issue_badges"
import { ConnectionCheckRequest } from "~/utils/connection/connection_check_request"
import { FEATURE_GROUPS, type FeatureId } from "~/utils/features/feature_groups"
import { FeatureSwitches } from "~/utils/features/feature_switches"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { SettingsStore } from "~/utils/settings/settings_store"

import { FakeYoutrack } from "../../support/fake_youtrack"

const BASE_URL = "https://first.youtrack.cloud"

const SETTINGS = { baseURL: `${BASE_URL}/`, youtrackToken: "first-token" }

const RESOLVED_AT = Date.UTC(2026, 0, 1)

const AVATAR_URL =
  "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='48' height='24'/>"

const ISSUES = {
  "PROJ-1": {
    customFields: [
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
    ]
  },
  "PROJ-2": {
    customFields: [
      { name: "State", value: null },
      {
        name: "Priority",
        value: {
          name: "Urgent",
          color: { id: "0", background: "#fff", foreground: "#444" }
        }
      }
    ]
  },
  "PROJ-3": {
    customFields: [{ name: "Type", value: { name: "Task" } }]
  },
  "PROJ-4": {
    customFields: [
      { name: "State", value: { name: "Open", color: null } },
      { name: "Priority", value: { name: "Major", color: null } }
    ],
    subtasks: {
      issues: [
        { resolved: RESOLVED_AT },
        { resolved: null },
        { resolved: RESOLVED_AT }
      ]
    }
  },
  "PROJ-5": {
    customFields: [
      { name: "State", value: { name: "Open", color: null } },
      { name: "Priority", value: { name: "Major", color: null } },
      {
        name: "Assignee",
        value: { fullName: "First User", avatarUrl: AVATAR_URL }
      }
    ],
    subtasks: { issues: [{ resolved: null }] },
    links: [
      {
        direction: "INWARD",
        linkType: { targetToSource: "depends on" },
        issues: [
          { idReadable: "PROJ-1", summary: "First summary", resolved: null },
          { idReadable: "PROJ-2", summary: null, resolved: null }
        ]
      }
    ]
  }
}

const CHANGED_ISSUE = {
  customFields: [{ name: "State", value: { name: "Done", color: null } }]
}

let root: Root
let youtrack: FakeYoutrack

beforeEach(async () => {
  youtrack = new FakeYoutrack(BASE_URL, ISSUES)
  vi.stubGlobal("fetch", youtrack.fetch)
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
})

test("shows the priority, then the state, of the issue in a swimlane", async () => {
  addSwimlane("PROJ-1")

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])
})

test("shows the subtask progress of the issue in a swimlane after its state", async () => {
  addSwimlane("PROJ-4")

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["Major", "Open", "2/3"])
  expect(badges().at(-1)?.title).toBe("Resolved subtasks: 2 of 3")
})

test.each([
  ["the issue in a swimlane", addSwimlane, ["Major", "Open", "Blocked", "0/1"]],
  ["a linked issue", addLinkedIssue, ["Open", "Blocked"]]
])("shows after the state that %s is blocked", async (_, addIssue, labels) => {
  addIssue("PROJ-5")

  renderBadges()

  await expect.poll(badgeLabels).toEqual(labels)
})

test.each([
  ["the issue in a swimlane", addSwimlane],
  ["a linked issue", addLinkedIssue]
])(
  "shows the avatar of the assignee of %s after its badges",
  async (_, addIssue) => {
    addIssue("PROJ-5")

    renderBadges()

    await expect
      .poll(() => badgeElements().at(-1))
      .toMatchObject({
        tagName: "IMG",
        src: new URL(AVATAR_URL).href,
        alt: "Assignee: First User",
        title: "Assignee: First User"
      })
  }
)

test("shows no avatar for an issue without an assignee", async () => {
  addLinkedIssue("PROJ-1")

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["To Verify"])
  expect(badgeElements().map(({ tagName }) => tagName)).toEqual(["SPAN"])
})

test("keeps the avatar of an assignee at its size when its row runs out of space", async () => {
  document.body.style.width = "0"
  addLinkedIssue("PROJ-5")

  renderBadges()

  await expect.poll(() => badgeElements().at(-1)?.tagName).toBe("IMG")
  expect(badgeElements().at(-1)?.getBoundingClientRect()).toMatchObject({
    width: 20,
    height: 20
  })
})

test("lists the blockers of an issue in the title of its badge", async () => {
  addLinkedIssue("PROJ-5")

  renderBadges()

  await expect
    .poll(() => badges().at(-1)?.title)
    .toBe("Depends on PROJ-1 First summary\nDepends on PROJ-2")
})

test("shows that an issue is blocked in the error color of the page", async () => {
  document.body.style.setProperty("--ring-error-color", "#010203")
  addLinkedIssue("PROJ-5")

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["Open", "Blocked"])
  expect(badgeColors().at(-1)).toMatchObject({
    border: "rgb(1, 2, 3)",
    foreground: "rgb(1, 2, 3)"
  })
})

test("shows the badges in the colors of the project", async () => {
  addSwimlane("PROJ-1")

  renderBadges()

  await expect.poll(badgeColors).toEqual([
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
})

test("shows a badge whose value is without a color in the colors of the page", async () => {
  document.body.style.setProperty("--ring-content-background-color", "#010203")
  document.body.style.setProperty("--ring-borders-color", "#040506")
  document.body.style.setProperty("--ring-text-color", "#070809")
  addSwimlane("PROJ-2")

  renderBadges()

  await expect.poll(badgeColors).toEqual([
    {
      background: "rgb(1, 2, 3)",
      border: "rgb(4, 5, 6)",
      foreground: "rgb(7, 8, 9)"
    }
  ])
})

test("keeps the line through a resolved issue off its badges", async () => {
  addSwimlane("PROJ-1").style.textDecoration = "line-through"

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])
  expect(badges().map((badge) => getComputedStyle(badge).display)).toEqual([
    "inline-block",
    "inline-block"
  ])
})

test.each([
  ["a swimlane", addSwimlane, [1, 1]],
  ["a linked issue", addLinkedIssue, [1]]
])("keeps every badge of %s on one line", async (_, addIssue, lineCounts) => {
  document.body.style.width = "0"
  addIssue("PROJ-1")

  renderBadges()

  await expect.poll(badgeLineCounts).toEqual(lineCounts)
})

test("shows only the state of a linked issue", async () => {
  addLinkedIssue("PROJ-4")

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["Open"])
})

test("shows no badge for a linked issue without a state", async () => {
  addLinkedIssue("PROJ-2")
  addLinkedIssue("PROJ-1")

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["To Verify"])
  expect(requestedIssueIds()).toEqual(["PROJ-2", "PROJ-1"])
})

test("shows the badges of an issue in every swimlane that contains it", async () => {
  const reactError = vi.spyOn(console, "error")
  const issueLink = addSwimlane("PROJ-1")
  addSwimlane("PROJ-1")

  renderBadges()
  await expect
    .poll(badgeLabels)
    .toEqual(["Show-stopper", "To Verify", "Show-stopper", "To Verify"])
  issueLink.remove()

  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])
  expect(reactError).not.toHaveBeenCalled()
})

test("shows no badge for a field without a value", async () => {
  addSwimlane("PROJ-2")

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["Urgent"])
})

test("shows no badge for an issue without a state and a priority", async () => {
  addSwimlane("PROJ-1")
  addSwimlane("PROJ-3")

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])
  expect(requestedIssueIds()).toEqual(["PROJ-1", "PROJ-3"])
})

test("requests an issue once for all of its badges", async () => {
  addSwimlane("PROJ-1")
  addLinkedIssue("PROJ-1")

  renderBadges()

  await expect
    .poll(badgeLabels)
    .toEqual(["Show-stopper", "To Verify", "To Verify"])
  expect(requestedIssueIds()).toEqual(["PROJ-1"])
})

test.each(["baseURL", "youtrackToken"] as const)(
  "requests no issue until the %s setting is stored",
  async (name) => {
    await SettingsStore.save({ ...SETTINGS, [name]: "" })
    addSwimlane("PROJ-1")
    await renderBadgesWithStoredSettings()
    expect(requestedIssueIds()).toEqual([])
    expect(document.querySelector("issue-badges")).toBeNull()

    await SettingsStore.save(SETTINGS)

    await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])
  }
)

test.each(["first.youtrack.cloud", "http://first.youtrack.cloud"])(
  "requests no issue from the base URL %s",
  async (baseURL) => {
    const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
    await SettingsStore.save({ baseURL })
    addSwimlane("PROJ-1")

    await renderBadgesWithStoredSettings()

    expect(requestedIssueIds()).toEqual([])
    expect(reportError).not.toHaveBeenCalled()
  }
)

test("requests no issue on the page of another YouTrack", async () => {
  await SettingsStore.save({ baseURL: "https://second.youtrack.cloud" })
  addSwimlane("PROJ-1")

  await renderBadgesWithStoredSettings()

  expect(requestedIssueIds()).toEqual([])
  expect(document.querySelector("issue-badges")).toBeNull()
})

test("requests the issue from the YouTrack of a page that was pasted as the base URL", async () => {
  await SettingsStore.save({
    baseURL: `${BASE_URL}/youtrack/agiles/1-2/current`
  })
  addSwimlane("PROJ-1")

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])
})

test("requests the issue again, and shows each badge once, after the token changes", async () => {
  addSwimlane("PROJ-1")
  renderBadges()
  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])

  await SettingsStore.save({ ...SETTINGS, youtrackToken: "second-token" })

  await vi.waitFor(() =>
    expect(youtrack.receivedRequests).toEqual([
      { issueId: "PROJ-1", authorization: "Bearer first-token" },
      { issueId: "PROJ-1", authorization: "Bearer second-token" }
    ])
  )
  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])
})

test("requests no issue again when something else is stored", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "Date"], shouldAdvanceTime: true })
  const read = vi.spyOn(SettingsStore, "read")
  addSwimlane("PROJ-1")
  renderBadges()
  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])

  vi.advanceTimersByTime(REQUEST_INTERVAL_MS / 2)
  await browser.storage.sync.set({ other: "setting" })
  await vi.waitFor(() => expect(read).toHaveResolvedTimes(2))
  addSwimlane("PROJ-2")

  await expect.poll(badgeLabels).toContain("Urgent")
  expect(requestedIssueIds()).toEqual(["PROJ-1", "PROJ-2"])
})

test.each([
  ["the page is focused", ["focus"]],
  ["the browser is online again", ["offline", "online"]]
])("shows the current badges of an issue when %s", async (_, eventTypes) => {
  vi.useFakeTimers({ toFake: ["setTimeout", "Date"], shouldAdvanceTime: true })
  addSwimlane("PROJ-1")
  renderBadges()
  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])

  youtrack.changeIssue("PROJ-1", CHANGED_ISSUE)
  vi.advanceTimersByTime(REQUEST_INTERVAL_MS / 2)
  for (const type of eventTypes) window.dispatchEvent(new Event(type))

  await expect.poll(badgeLabels).toEqual(["Done"])
})

test("shows the current badges of an issue while the page stays open", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "Date"], shouldAdvanceTime: true })
  addSwimlane("PROJ-1")
  renderBadges()
  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])

  youtrack.changeIssue("PROJ-1", CHANGED_ISSUE)
  vi.advanceTimersByTime(REQUEST_INTERVAL_MS)
  await expect.poll(badgeLabels).toEqual(["Done"])
  youtrack.changeIssue("PROJ-1", ISSUES["PROJ-1"])
  vi.advanceTimersByTime(REQUEST_INTERVAL_MS)

  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])
})

test("requests no issue again while the page is hidden", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "Date"], shouldAdvanceTime: true })
  addSwimlane("PROJ-1")
  renderBadges()
  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])

  vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden")
  vi.advanceTimersByTime(REQUEST_INTERVAL_MS)
  addSwimlane("PROJ-2")

  await expect.poll(badgeLabels).toContain("Urgent")
  expect(requestedIssueIds()).toEqual(["PROJ-1", "PROJ-2"])
})

test("keeps the badges of an issue when requesting it again fails", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "Date"], shouldAdvanceTime: true })
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  addSwimlane("PROJ-1")
  renderBadges()
  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])

  youtrack.deleteIssue("PROJ-1")
  vi.advanceTimersByTime(REQUEST_INTERVAL_MS)
  await vi.waitFor(() =>
    expect(reportError).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ name: "IssueRequestError" })
    )
  )

  expect(badgeLabels()).toEqual(["Show-stopper", "To Verify"])
})

test("requests an issue once when its request fails", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "Date"], shouldAdvanceTime: true })
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  addSwimlane("PROJ-404")
  renderBadges()
  await vi.waitFor(() => expect(reportError).toHaveBeenCalledOnce())

  vi.advanceTimersByTime(REQUEST_INTERVAL_MS)
  addSwimlane("PROJ-1")

  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])
  expect(requestedIssueIds()).toEqual(["PROJ-404", "PROJ-1"])
})

test("removes the badges after the token is cleared", async () => {
  addSwimlane("PROJ-1")
  renderBadges()
  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])

  await SettingsStore.save({ ...SETTINGS, youtrackToken: "" })

  await vi.waitFor(() =>
    expect(document.querySelector("issue-badges")).toBeNull()
  )
})

test("shows the badges of the issue that replaced another in a swimlane", async () => {
  const issueLink = addSwimlane("PROJ-1")
  renderBadges()
  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])

  issueLink.textContent = "PROJ-2"

  await expect.poll(badgeLabels).toEqual(["Urgent"])
})

test("reports a failed request and shows the badges of the other issues", async () => {
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  addSwimlane("PROJ-404")
  addSwimlane("PROJ-1")

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])
  await vi.waitFor(() =>
    expect(reportError).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        name: "IssueRequestError",
        message: "Request for issue PROJ-404 failed with status 404"
      })
    )
  )
})

test.each([
  [401, 1],
  [404, 0]
])(
  "asks for a check of the connection when a request fails with status %s: %s times",
  async (status, count) => {
    const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
    const send = vi.spyOn(ConnectionCheckRequest, "send").mockReturnValue()
    vi.stubGlobal("fetch", async () => new Response(null, { status }))
    addSwimlane("PROJ-1")

    renderBadges()

    await vi.waitFor(() => expect(reportError).toHaveBeenCalledOnce())
    expect(send).toHaveBeenCalledTimes(count)
  }
)

test.each<[FeatureId, string[]]>([
  ["swimlane_priority", ["Open", "Blocked", "0/1", "First User"]],
  ["swimlane_state", ["Major", "Blocked", "0/1", "First User"]],
  ["swimlane_blocked", ["Major", "Open", "0/1", "First User"]],
  ["swimlane_subtask_progress", ["Major", "Open", "Blocked", "First User"]],
  ["swimlane_assignee", ["Major", "Open", "Blocked", "0/1"]]
])(
  "shows every badge in a swimlane but the one whose feature %s is off",
  async (featureId, labels) => {
    await FeatureSwitchesStore.save(featureId, false)
    addSwimlane("PROJ-5")

    renderBadges()

    await expect.poll(featureLabels).toEqual(labels)
  }
)

test.each<[FeatureId, string[]]>([
  ["linked_issue_state", ["Blocked", "First User"]],
  ["linked_issue_blocked", ["Open", "First User"]],
  ["linked_issue_assignee", ["Open", "Blocked"]]
])(
  "shows every badge of a linked issue but the one whose feature %s is off",
  async (featureId, labels) => {
    await FeatureSwitchesStore.save(featureId, false)
    addLinkedIssue("PROJ-5")

    renderBadges()

    await expect.poll(featureLabels).toEqual(labels)
  }
)

test("shows a badge in one place whose feature is off in the other", async () => {
  await FeatureSwitchesStore.save("linked_issue_state", false)
  addSwimlane("PROJ-5")
  addLinkedIssue("PROJ-5")

  renderBadges()

  await expect
    .poll(featureLabels)
    .toEqual([
      "Major",
      "Open",
      "Blocked",
      "0/1",
      "First User",
      "Blocked",
      "First User"
    ])
})

test("removes a badge from an open page when its feature is turned off, and requests nothing", async () => {
  addLinkedIssue("PROJ-5")
  renderBadges()
  await expect.poll(featureLabels).toEqual(["Open", "Blocked", "First User"])

  await FeatureSwitchesStore.save("linked_issue_blocked", false)

  await expect.poll(featureLabels).toEqual(["Open", "First User"])
  expect(requestedIssueIds()).toEqual(["PROJ-5"])
})

test("shows a badge on an open page when its feature is turned on", async () => {
  await FeatureSwitchesStore.save("linked_issue_blocked", false)
  addLinkedIssue("PROJ-5")
  renderBadges()
  await expect.poll(featureLabels).toEqual(["Open", "First User"])

  await FeatureSwitchesStore.save("linked_issue_blocked", true)

  await expect.poll(featureLabels).toEqual(["Open", "Blocked", "First User"])
})

test("requests no issue in a place whose features are all off, and adds nothing to it", async () => {
  await Promise.all(
    FEATURE_GROUPS.linkedIssues.featureIds.map((featureId) =>
      FeatureSwitchesStore.save(featureId, false)
    )
  )
  addLinkedIssue("PROJ-1")
  addSwimlane("PROJ-5")

  renderBadges()

  await expect
    .poll(featureLabels)
    .toEqual(["Major", "Open", "Blocked", "0/1", "First User"])
  expect(requestedIssueIds()).toEqual(["PROJ-5"])
  expect(document.querySelectorAll("issue-badges")).toHaveLength(1)
})

test("requests no issue before the feature switches are read", async () => {
  const { promise: featureSwitches, resolve: finishRead } =
    Promise.withResolvers<FeatureSwitches>()
  vi.spyOn(FeatureSwitchesStore, "read").mockReturnValueOnce(featureSwitches)
  const readSettings = vi.spyOn(SettingsStore, "read")
  addLinkedIssue("PROJ-5")

  renderBadges()

  await vi.waitFor(() => expect(readSettings).toHaveResolved())
  expect(requestedIssueIds()).toEqual([])
  finishRead(new FeatureSwitches())
  await expect.poll(featureLabels).toEqual(["Open", "Blocked", "First User"])
})

function renderBadges() {
  root = createRoot(document.createElement("div"))
  root.render(<IssueBadges pageOrigin={BASE_URL} />)
}

async function renderBadgesWithStoredSettings() {
  const readSettings = vi.spyOn(SettingsStore, "read")
  const readFeatureSwitches = vi.spyOn(FeatureSwitchesStore, "read")

  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  await act(async () => renderBadges())
  await act(() =>
    vi.waitFor(() => {
      expect(readSettings).toHaveResolved()
      expect(readFeatureSwitches).toHaveResolved()
    })
  )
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
  linkedTicket.style.display = "flex"
  const issueLink = document.createElement("a")
  issueLink.dataset.test = "item-id-link"
  issueLink.textContent = issueId
  linkedTicket.append(issueLink)
  document.body.append(linkedTicket)
}

function badges() {
  return badgeElements().filter((element) => element instanceof HTMLSpanElement)
}

function badgeElements() {
  return [...document.querySelectorAll("issue-badges")].flatMap((element) => [
    ...element.shadowRoot!.querySelectorAll<HTMLElement>("span, img")
  ])
}

function badgeLabels() {
  return badges().map(({ textContent }) => textContent)
}

function featureLabels() {
  return badgeElements().map((element) =>
    element instanceof HTMLImageElement
      ? element.alt.replace("Assignee: ", "")
      : element.textContent
  )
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

function badgeLineCounts() {
  return badges().map((badge) => {
    const text = document.createRange()
    text.selectNodeContents(badge)
    return text.getClientRects().length
  })
}

function requestedIssueIds() {
  return youtrack.receivedRequests.map(({ issueId }) => issueId)
}
