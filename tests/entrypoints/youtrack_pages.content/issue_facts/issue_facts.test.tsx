import { createRoot, type Root } from "react-dom/client"
import { unload } from "swr"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { browser } from "wxt/browser"

import { REQUEST_INTERVAL_MS } from "~/entrypoints/youtrack_pages.content/request_while_mounted"
import { YoutrackPages } from "~/entrypoints/youtrack_pages.content/youtrack_pages"
import { FEATURE_GROUPS, type FeatureId } from "~/utils/features/feature_groups"
import { FeatureSwitches } from "~/utils/features/feature_switches"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { PageFailureStore } from "~/utils/page_failures/page_failure_store"
import { ISSUE_REQUEST } from "~/utils/page_requests/issue_request"
import { SettingsStore } from "~/utils/settings/settings_store"

import { FakeMessages } from "../../../support/fake_messages"
import { FakePageLogin } from "../../../support/fake_page_login"
import { FakeServiceWorker } from "../../../support/fake_service_worker"
import { FakeYoutrack } from "../../../support/fake_youtrack"

import "@jetbrains/ring-ui-built/components/style.css"

const BASE_URL = "https://first.youtrack.cloud"

const SETTINGS = { baseURL: `${BASE_URL}/`, youtrackToken: "first-token" }

const DAY_MS = 24 * 60 * 60_000
const TWELVE_DAYS_AGO = Date.now() - 12 * DAY_MS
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
    created: TWELVE_DAYS_AGO,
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

const SWIMLANE_TITLE = ".yt-agile-table__row-title__summary"

const CHANGED_ISSUE = {
  customFields: [{ name: "State", value: { name: "Done", color: null } }]
}

let root: Root
let youtrack: FakeYoutrack

beforeEach(async () => {
  youtrack = new FakeYoutrack(BASE_URL, ISSUES)
  vi.stubGlobal("fetch", youtrack.fetch)
  await SettingsStore.save(SETTINGS)
  FakeServiceWorker.start(BASE_URL)
  await switchTimeInState(false)
})

afterEach(async () => {
  root.unmount()
  await vi.waitFor(() =>
    expect(document.querySelector("issue-facts")).toBeNull()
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
})

test.each([
  ["the issue in a swimlane", addSwimlane, ["Major", "Open", "Blocked", "0/1"]],
  ["a linked issue", addLinkedIssue, ["Open", "Blocked", "0/1"]]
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

    await expect.poll(() => avatars().at(-1)).toBeInstanceOf(HTMLImageElement)
    expect(avatars()[0]).toHaveProperty("src", new URL(AVATAR_URL).href)
    expect(avatars()[0]?.ariaLabel).toBe("Assignee: First User")
    expect(badges().at(-1)?.title).toBe("Assignee: First User")
  }
)

test("shows no avatar for an issue without an assignee", async () => {
  addLinkedIssue("PROJ-1")

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["To Verify"])
  expect(badges()).toHaveLength(1)
  expect(avatars()).toEqual([])
})

test.each([
  ["a swimlane", addSwimlane],
  ["a linked issue", addLinkedIssue]
])(
  "shows the avatar of an assignee in %s as the rounded square of Ring UI",
  async (_, addIssue) => {
    addIssue("PROJ-5")

    renderBadges()

    await expect.poll(avatars).toHaveLength(1)
    expect(getComputedStyle(avatars()[0]!).borderRadius).toBe("4px")
  }
)

test("shows the initials of an assignee whose avatar cannot be loaded", async () => {
  youtrack.changeIssue("PROJ-1", {
    customFields: [
      {
        name: "Assignee",
        value: { fullName: "First User", avatarUrl: "data:image/png,broken" }
      }
    ]
  })
  addLinkedIssue("PROJ-1")

  renderBadges()

  await expect.poll(() => avatars()[0]?.textContent).toMatch(/^FU/)
  expect(badges().at(-1)?.title).toBe("Assignee: First User")
})

test("keeps the avatar of an assignee at its size when its row runs out of space", async () => {
  document.body.style.width = "0"
  addLinkedIssue("PROJ-5")

  renderBadges()

  await expect.poll(avatars).toHaveLength(1)
  expect(avatars()[0]?.getBoundingClientRect()).toMatchObject({
    width: 20,
    height: 20
  })
})

test("lists the blockers of an issue in the title of its badge", async () => {
  addLinkedIssue("PROJ-5")

  renderBadges()

  await expect
    .poll(() => textBadges()[1]?.title)
    .toBe("Depends on PROJ-1 First summary\nDepends on PROJ-2")
})

test("shows that an issue is blocked in the error colors of the page", async () => {
  setPageProperty("--ring-removed-subtle-background-color", "#010203")
  setPageProperty("--ring-error-tag-text-color", "#040506")
  addLinkedIssue("PROJ-5")

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["Open", "Blocked", "0/1"])
  expect(badgeColors()[1]).toEqual({
    background: "rgb(1, 2, 3)",
    foreground: "rgb(4, 5, 6)"
  })
})

test("shows the badges in the colors of the project", async () => {
  addSwimlane("PROJ-1")

  renderBadges()

  await expect.poll(badgeColors).toEqual([
    { background: "rgb(219, 59, 75)", foreground: "rgb(255, 255, 255)" },
    { background: "rgb(255, 175, 15)", foreground: "rgb(82, 52, 2)" }
  ])
})

test("shows a badge whose value is without a color in the colors of the page", async () => {
  setPageProperty("--ring-tag-background-color", "#010203")
  setPageProperty("--ring-text-color", "#040506")
  addSwimlane("PROJ-2")

  renderBadges()

  await expect
    .poll(badgeColors)
    .toEqual([{ background: "rgb(1, 2, 3)", foreground: "rgb(4, 5, 6)" }])
})

test("leaves every property of Ring UI as the page sets it", async () => {
  addSwimlane("PROJ-1")

  renderBadges()

  await expect.poll(badges).toHaveLength(2)
  const host = document.querySelector("issue-facts")!
  const properties = [...getComputedStyle(document.body)].filter((property) =>
    property.startsWith("--ring-")
  )
  expect(properties).not.toEqual([])
  expect(
    properties.filter(
      (property) =>
        getComputedStyle(host).getPropertyValue(property) !==
        getComputedStyle(document.body).getPropertyValue(property)
    )
  ).toEqual([])
})

test.each([
  ["a swimlane", addSwimlane],
  ["a linked issue", addLinkedIssue]
])("shows no badge of %s above what covers it", async (_, addIssue) => {
  await switchTimeInState(true)
  addIssue("PROJ-5")
  const cover = document.createElement("div")
  cover.style.cssText = "position: sticky; height: 100px; margin-top: -100px"
  document.body.append(cover)

  renderBadges()

  await expect.poll(badgeLabels).toContain("12d")
  const covering = badges().map((badge) => {
    const { left, right, top, bottom } = badge.getBoundingClientRect()
    return document.elementFromPoint((left + right) / 2, (top + bottom) / 2)
  })
  expect(covering).toEqual(badges().map(() => cover))
})

test("adds nothing to the height of a swimlane", async () => {
  await switchTimeInState(true)
  const swimlane = addSwimlane("PROJ-5").closest<HTMLElement>(SWIMLANE_TITLE)!
  swimlane.style.width = "1000px"
  swimlane.style.font = "14px/16px sans-serif"
  const { height } = swimlane.getBoundingClientRect()

  renderBadges()

  await expect.poll(badgeLabels).toContain("12d")
  expect(swimlane.getBoundingClientRect().height).toBe(height)
})

test("shows the badges of a swimlane after everything in its title, 8 pixels apart from it", async () => {
  setPageProperty("--ring-unit", "8px")
  const issueLink = addSwimlane("PROJ-1")
  const editIcon = issueLink.nextElementSibling!
  const boxes = () =>
    [issueLink, editIcon].map((element) => element.getBoundingClientRect())
  const before = boxes()

  renderBadges()

  await expect.poll(badges).toHaveLength(2)
  expect(boxes()).toEqual(before)
  const [first, second] = badges().map((badge) => badge.getBoundingClientRect())
  expect(first!.left - editIcon.getBoundingClientRect().right).toBe(8)
  expect(second!.left - first!.right).toBe(4)
})

test("shows the badges of linked issues in a column at the end of their rows", async () => {
  setPageProperty("--ring-unit", "8px")
  const rows = [
    addLinkedIssue("PROJ-1", "First summary"),
    addLinkedIssue("PROJ-4", "Summary of the second issue")
  ]
  const boxes = () =>
    rows.flatMap((row) =>
      [...row.querySelectorAll("a")].map((link) => link.getBoundingClientRect())
    )
  const before = boxes()

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["To Verify", "Open", "2/3"])
  expect(boxes()).toEqual(before)
  const [toVerify, open, progress] = badges().map((badge) =>
    badge.getBoundingClientRect()
  )
  expect(toVerify!.right).toBe(rows[0]!.getBoundingClientRect().right)
  expect(progress!.right).toBe(rows[1]!.getBoundingClientRect().right)
  expect(progress!.left - open!.right).toBe(4)
})

test("leaves a long summary of a linked issue 8 pixels apart from its badges, which keep their width", async () => {
  setPageProperty("--ring-unit", "8px")
  addLinkedIssue("PROJ-5", "First summary")
  const row = addLinkedIssue("PROJ-5", "long summary ".repeat(60))

  renderBadges()

  await expect.poll(badges).toHaveLength(8)
  const issue = row.querySelector("[data-test=issue-item]")!
  const boxes = badges().map((badge) => badge.getBoundingClientRect())
  const widths = boxes.map(({ width }) => width)
  expect(boxes[4]!.left - issue.getBoundingClientRect().right).toBe(8)
  expect(boxes[7]!.right).toBe(row.getBoundingClientRect().right)
  expect(widths.slice(4)).toEqual(widths.slice(0, 4))
})

test("keeps the ids of linked issues in one column, however long their summaries are", async () => {
  const rows = ["First summary", "long summary ".repeat(60)].map((summary) =>
    addLinkedIssue("PROJ-5", summary)
  )
  for (const row of rows) {
    const star = document.createElement("div")
    star.style.width = "24px"
    row.prepend(star)
  }

  renderBadges()

  await expect.poll(badges).toHaveLength(8)
  expect(
    rows.map(
      (row) =>
        row.querySelector("a")!.getBoundingClientRect().left -
        row.getBoundingClientRect().left
    )
  ).toEqual([24, 24])
})

test("applies no styles to the page once it shows no badge of a linked issue", async () => {
  const styleSheetCount = document.adoptedStyleSheets.length
  await switchLinkedIssues(false)
  addLinkedIssue("PROJ-1")
  addSwimlane("PROJ-1")
  renderBadges()
  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])
  const withoutLinkedIssues = document.adoptedStyleSheets.length

  await switchLinkedIssues(true)
  await expect.poll(badgeLabels).toHaveLength(4)
  expect(document.adoptedStyleSheets.length).toBe(withoutLinkedIssues + 1)

  await switchLinkedIssues(false)
  await expect.poll(badgeLabels).toHaveLength(2)
  expect(document.adoptedStyleSheets.length).toBe(withoutLinkedIssues)
  root.unmount()
  await vi.waitFor(() =>
    expect(document.adoptedStyleSheets).toHaveLength(styleSheetCount)
  )
})

test("centers the badges of a linked issue in its row", async () => {
  const row = addLinkedIssue("PROJ-1")
  row.style.height = "60px"

  renderBadges()

  await expect.poll(badges).toHaveLength(1)
  expect(middle(badges()[0]!.firstElementChild!)).toBe(middle(row))
})

test("spaces the letters of a badge as Ring UI does, also where the page spaces them wider", async () => {
  addSwimlane("PROJ-1").closest<HTMLElement>(
    SWIMLANE_TITLE
  )!.style.letterSpacing = "5px"

  renderBadges()

  await expect.poll(badges).toHaveLength(2)
  expect(
    badges().map((badge) => getComputedStyle(badge).letterSpacing)
  ).toEqual(["normal", "normal"])
})

test("keeps the line through a resolved issue off its badges", async () => {
  addSwimlane("PROJ-1").style.textDecoration = "line-through"

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])
  expect(badges().map((badge) => getComputedStyle(badge).display)).toEqual([
    "inline-flex",
    "inline-flex"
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

test("shows the state and the subtask progress of a linked issue", async () => {
  addLinkedIssue("PROJ-4")

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["Open", "2/3"])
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

test("shows the badges with the login of the page, without settings", async () => {
  await browser.storage.local.clear()
  FakePageLogin.signIn("page-token")
  addSwimlane("PROJ-1")

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])
  expect(youtrack.receivedRequests).toEqual([
    { issueId: "PROJ-1", authorization: "Bearer page-token" }
  ])
})

test("shows the badges with the saved token when YouTrack rejects the login of the page", async () => {
  rejectPageLogin()
  addSwimlane("PROJ-1")

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])
  expect(youtrack.receivedRequests).toEqual([
    { issueId: "PROJ-1", authorization: "Bearer page-token" },
    { issueId: "PROJ-1", authorization: "Bearer first-token" }
  ])
})

test("shows the badges with the saved token of a page that was pasted as the base URL", async () => {
  rejectPageLogin()
  await SettingsStore.save({
    baseURL: `${BASE_URL}/youtrack/agiles/1-2/current`
  })
  addSwimlane("PROJ-1")

  renderBadges()

  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])
})

test("shows no badges when YouTrack rejects the login of the page and the token is of another YouTrack", async () => {
  rejectPageLogin()
  await SettingsStore.save({ baseURL: "https://second.youtrack.cloud" })
  const send = vi.spyOn(ISSUE_REQUEST, "send")
  addSwimlane("PROJ-1")

  renderBadges()

  await vi.waitFor(() =>
    expect(send.mock.settledResults).toEqual([
      expect.objectContaining({ type: "rejected" })
    ])
  )
  expect(badgeLabels()).toEqual([])
})

test("reports that YouTrack takes neither the login of the page nor a token, and that the page works again once a token is saved", async () => {
  rejectPageLogin()
  await browser.storage.local.clear()
  addSwimlane("PROJ-1")

  renderBadges()

  await expect.poll(storedFailures).toEqual([
    {
      tabId: FakeMessages.TAB_ID,
      record: { origin: BASE_URL, failure: "login_rejected" }
    }
  ])
  await SettingsStore.save(SETTINGS)
  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])
  await expect.poll(storedFailures).toEqual([])
})

test("reports no failure while the login of the page has expired and no token is saved", async () => {
  FakePageLogin.signIn("page-token", { expiresIn: 0 })
  await browser.storage.local.clear()
  const send = vi.spyOn(ISSUE_REQUEST, "send")
  addSwimlane("PROJ-1")

  renderBadges()

  await vi.waitFor(() =>
    expect(send.mock.settledResults).toEqual([
      expect.objectContaining({ type: "rejected" })
    ])
  )
  expect(await storedFailures()).toEqual([])
})

test("requests the issue again with the new token, and shows each badge once, after the token changes", async () => {
  rejectPageLogin()
  addSwimlane("PROJ-1")
  renderBadges()
  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])

  await SettingsStore.save({ ...SETTINGS, youtrackToken: "second-token" })

  await vi.waitFor(() =>
    expect(youtrack.receivedRequests.slice(2)).toEqual([
      { issueId: "PROJ-1", authorization: "Bearer page-token" },
      { issueId: "PROJ-1", authorization: "Bearer second-token" }
    ])
  )
  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])
})

test("requests no issue again when something else is stored", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "Date"], shouldAdvanceTime: true })
  addSwimlane("PROJ-1")
  renderBadges()
  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])

  vi.advanceTimersByTime(REQUEST_INTERVAL_MS / 2)
  await browser.storage.sync.set({ other: "setting" })
  await browser.storage.local.set({ other: "setting" })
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

test("removes the badges after the token is cleared while YouTrack rejects the login of the page", async () => {
  rejectPageLogin()
  addSwimlane("PROJ-1")
  renderBadges()
  await expect.poll(badgeLabels).toEqual(["Show-stopper", "To Verify"])

  await SettingsStore.save({ ...SETTINGS, youtrackToken: "" })

  await expect.poll(badgeLabels).toEqual([])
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

test.each<[FeatureId, string[]]>([
  ["swimlane_priority", ["Open", "12d", "Blocked", "0/1", "First User"]],
  ["swimlane_state", ["Major", "12d", "Blocked", "0/1", "First User"]],
  ["swimlane_time_in_state", ["Major", "Open", "Blocked", "0/1", "First User"]],
  ["swimlane_blocked", ["Major", "Open", "12d", "0/1", "First User"]],
  [
    "swimlane_subtask_progress",
    ["Major", "Open", "12d", "Blocked", "First User"]
  ],
  ["swimlane_assignee", ["Major", "Open", "12d", "Blocked", "0/1"]]
])(
  "shows every badge in a swimlane but the one whose feature %s is off",
  async (featureId, labels) => {
    await switchTimeInState(true)
    await FeatureSwitchesStore.save(featureId, false)
    addSwimlane("PROJ-5")

    renderBadges()

    await expect.poll(featureLabels).toEqual(labels)
  }
)

test.each<[FeatureId, string[]]>([
  ["linked_issue_state", ["12d", "Blocked", "0/1", "First User"]],
  ["linked_issue_time_in_state", ["Open", "Blocked", "0/1", "First User"]],
  ["linked_issue_blocked", ["Open", "12d", "0/1", "First User"]],
  ["linked_issue_subtask_progress", ["Open", "12d", "Blocked", "First User"]],
  ["linked_issue_assignee", ["Open", "12d", "Blocked", "0/1"]]
])(
  "shows every badge of a linked issue but the one whose feature %s is off",
  async (featureId, labels) => {
    await switchTimeInState(true)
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
      "0/1",
      "First User"
    ])
})

test("removes a badge from an open page when its feature is turned off, and requests nothing", async () => {
  addLinkedIssue("PROJ-5")
  renderBadges()
  await expect
    .poll(featureLabels)
    .toEqual(["Open", "Blocked", "0/1", "First User"])

  await FeatureSwitchesStore.save("linked_issue_blocked", false)

  await expect.poll(featureLabels).toEqual(["Open", "0/1", "First User"])
  expect(requestedIssueIds()).toEqual(["PROJ-5"])
})

test("shows a badge on an open page when its feature is turned on", async () => {
  await FeatureSwitchesStore.save("linked_issue_blocked", false)
  addLinkedIssue("PROJ-5")
  renderBadges()
  await expect.poll(featureLabels).toEqual(["Open", "0/1", "First User"])

  await FeatureSwitchesStore.save("linked_issue_blocked", true)

  await expect
    .poll(featureLabels)
    .toEqual(["Open", "Blocked", "0/1", "First User"])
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
  expect(document.querySelectorAll("issue-facts")).toHaveLength(1)
})

test("requests no issue before the feature switches are read", async () => {
  const { promise: featureSwitches, resolve: finishRead } =
    Promise.withResolvers<FeatureSwitches>()
  const readFeatureSwitches = vi
    .spyOn(FeatureSwitchesStore, "read")
    .mockReturnValueOnce(featureSwitches)
  const readSettings = vi.spyOn(SettingsStore, "read")
  addLinkedIssue("PROJ-5")

  renderBadges()

  await vi.waitFor(() => expect(readFeatureSwitches).toHaveBeenCalledOnce())
  expect(readSettings).not.toHaveBeenCalled()
  expect(requestedIssueIds()).toEqual([])
  finishRead(new FeatureSwitches())
  await expect
    .poll(featureLabels)
    .toEqual(["Open", "12d", "Blocked", "0/1", "First User"])
})

function renderBadges() {
  root = createRoot(document.createElement("div"))
  root.render(<YoutrackPages pageOrigin={BASE_URL} />)
}

function storedFailures() {
  return PageFailureStore.readAll()
}

function rejectPageLogin() {
  FakePageLogin.signIn("page-token")
  youtrack.rejectToken("page-token")
}

async function switchLinkedIssues(isOn: boolean) {
  await Promise.all(
    FEATURE_GROUPS.linkedIssues.featureIds.map((featureId) =>
      FeatureSwitchesStore.save(featureId, isOn)
    )
  )
}

async function switchTimeInState(isOn: boolean) {
  await FeatureSwitchesStore.save("swimlane_time_in_state", isOn)
  await FeatureSwitchesStore.save("linked_issue_time_in_state", isOn)
}

function addSwimlane(issueId: string) {
  const title = document.createElement("div")
  title.className = "yt-agile-table__row-title__summary"
  const issue = document.createElement("span")
  const issueLink = document.createElement("a")
  issueLink.className = "yt-swimlane-issue-id"
  issueLink.textContent = issueId
  const editIcon = document.createElement("span")
  editIcon.style.cssText = "display: inline-block; width: 14px"
  issue.append("First summary ", issueLink, editIcon)
  title.append(issue)
  document.body.append(title)
  return issueLink
}

function addLinkedIssue(issueId: string, summary = "First summary") {
  const linkedTicket = document.createElement("div")
  linkedTicket.dataset.test = "linked-ticket"
  linkedTicket.style.cssText = "display: flex; width: 400px"
  const issue = document.createElement("div")
  issue.dataset.test = "issue-item"
  issue.style.cssText = "overflow: hidden; white-space: nowrap"
  const issueLink = document.createElement("a")
  issueLink.dataset.test = "item-id-link"
  issueLink.textContent = issueId
  const summaryLink = document.createElement("a")
  summaryLink.textContent = summary
  issue.append(issueLink, " ", summaryLink)
  linkedTicket.append(issue)
  document.body.append(linkedTicket)
  return linkedTicket
}

function middle(element: Element) {
  const { top, bottom } = element.getBoundingClientRect()
  return (top + bottom) / 2
}

function badges() {
  return elementsInBadges<HTMLElement>(".badge")
}

function avatars() {
  return elementsInBadges<HTMLElement>("[data-test=avatar]")
}

function elementsInBadges<Found extends Element>(selector: string) {
  return [...document.querySelectorAll("issue-facts")].flatMap((host) => [
    ...host.shadowRoot!.querySelectorAll<Found>(selector)
  ])
}

function textBadges() {
  return badges().filter((badge) => !badge.querySelector("[data-test=avatar]"))
}

function badgeLabels() {
  return textBadges().map(({ textContent }) => textContent.trim())
}

function featureLabels() {
  return badges().map(
    (badge) =>
      badge
        .querySelector("[data-test=avatar]")
        ?.ariaLabel?.replace("Assignee: ", "") ?? badge.textContent.trim()
  )
}

function badgeColors() {
  return elementsInBadges<HTMLElement>("[data-test~=ring-tag]").map((tag) => {
    const { backgroundColor, color } = getComputedStyle(tag)
    const isFilled = backgroundColor !== "rgba(0, 0, 0, 0)"

    return {
      background: isFilled
        ? backgroundColor
        : getComputedStyle(tag.parentElement!).backgroundColor,
      foreground: color
    }
  })
}

function setPageProperty(name: string, value: string) {
  document.body.style.setProperty(name, value)
}

function badgeLineCounts() {
  return elementsInBadges("[data-test~=ring-tag] > span").map((label) => {
    const text = document.createRange()
    text.selectNodeContents(label)
    return text.getClientRects().length
  })
}

function requestedIssueIds() {
  return youtrack.receivedRequests.map(({ issueId }) => issueId)
}
