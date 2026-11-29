import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { unload } from "swr"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { fakeBrowser } from "wxt/testing/fake-browser"

import { SettingsStore } from "~/settings/settings_store"

import { IssueBadges } from "./issue_badges"

const BASE_URL = "https://first.youtrack.cloud"

const ISSUE_FIELDS: Record<string, object[]> = {
  "PROJ-1": [
    { name: "State", value: { name: "Open" } },
    { name: "Priority", value: { name: "Major" } }
  ],
  "PROJ-2": [
    { name: "State", value: null },
    { name: "Priority", value: { name: "Normal" } }
  ],
  "PROJ-3": [{ name: "Assignee", value: { name: "First assignee" } }]
}

let root: Root
let requests: { issueId: string; authorization: string | null }[]

beforeEach(async () => {
  fakeBrowser.reset()
  requests = []
  vi.stubGlobal("fetch", vi.fn(youtrackResponse))
  await SettingsStore.save("baseURL", `${BASE_URL}/`)
  await SettingsStore.save("youtrackToken", "first-token")
})

afterEach(async () => {
  root.unmount()
  await vi.waitFor(() =>
    expect(document.querySelector("issue-badges")).toBeNull()
  )
  await unload({ revalidate: false })
  document.body.replaceChildren()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test("shows the priority, then the state, of the issue in a swimlane", async () => {
  addSwimlane("PROJ-1")

  renderBadges()

  await vi.waitFor(() => expect(badgeLabels()).toEqual(["Major", "Open"]))
  expect(badgeClasses()).toEqual(["ch-badge ch-major", "ch-badge ch-open"])
})

test("shows only the state of a subtask", async () => {
  addSubtask("PROJ-1")

  renderBadges()

  await vi.waitFor(() => expect(badgeLabels()).toEqual(["Open"]))
})

test("shows no badge for a subtask whose issue is without a state", async () => {
  addSubtask("PROJ-2")
  addSubtask("PROJ-1")

  renderBadges()

  await vi.waitFor(() => expect(badgeLabels()).toEqual(["Open"]))
  expect(requestedIssueIds()).toEqual(["PROJ-2", "PROJ-1"])
})

test("shows the badges of an issue in every swimlane that contains it", async () => {
  const reactError = vi.spyOn(console, "error")
  const issueLink = addSwimlane("PROJ-1")
  addSwimlane("PROJ-1")

  renderBadges()
  await vi.waitFor(() =>
    expect(badgeLabels()).toEqual(["Major", "Open", "Major", "Open"])
  )
  issueLink.remove()

  await vi.waitFor(() => expect(badgeLabels()).toEqual(["Major", "Open"]))
  expect(reactError).not.toHaveBeenCalled()
})

test("shows no badge for a field without a value", async () => {
  addSwimlane("PROJ-2")

  renderBadges()

  await vi.waitFor(() => expect(badgeLabels()).toEqual(["Normal"]))
})

test("shows no badge for an issue without a state and a priority", async () => {
  addSwimlane("PROJ-1")
  addSwimlane("PROJ-3")

  renderBadges()

  await vi.waitFor(() => expect(badgeLabels()).toEqual(["Major", "Open"]))
  expect(requestedIssueIds()).toEqual(["PROJ-1", "PROJ-3"])
})

test("requests an issue once for all of its badges", async () => {
  addSwimlane("PROJ-1")
  addSubtask("PROJ-1")

  renderBadges()

  await vi.waitFor(() =>
    expect(badgeLabels()).toEqual(["Major", "Open", "Open"])
  )
  expect(requestedIssueIds()).toEqual(["PROJ-1"])
})

test.each(["baseURL", "youtrackToken"] as const)(
  "requests no issue until the %s setting is stored",
  async (name) => {
    const settings = await SettingsStore.read()
    await SettingsStore.save(name, "")
    addSwimlane("PROJ-1")
    await renderBadgesWithStoredSettings()
    expect(fetch).not.toHaveBeenCalled()
    expect(document.querySelector("issue-badges")).toBeNull()

    await SettingsStore.save(name, settings[name])

    await vi.waitFor(() => expect(badgeLabels()).toEqual(["Major", "Open"]))
  }
)

test("requests the issue again, and shows each badge once, after the token changes", async () => {
  addSwimlane("PROJ-1")
  renderBadges()
  await vi.waitFor(() => expect(badgeLabels()).toEqual(["Major", "Open"]))

  await SettingsStore.save("youtrackToken", "second-token")

  await vi.waitFor(() =>
    expect(requests).toEqual([
      { issueId: "PROJ-1", authorization: "Bearer first-token" },
      { issueId: "PROJ-1", authorization: "Bearer second-token" }
    ])
  )
  await vi.waitFor(() => expect(badgeLabels()).toEqual(["Major", "Open"]))
})

test("removes the badges after the token is cleared", async () => {
  addSwimlane("PROJ-1")
  renderBadges()
  await vi.waitFor(() => expect(badgeLabels()).toEqual(["Major", "Open"]))

  await SettingsStore.save("youtrackToken", "")

  await vi.waitFor(() =>
    expect(document.querySelector("issue-badges")).toBeNull()
  )
})

test("shows the badges of the issue that replaced another in a swimlane", async () => {
  const issueLink = addSwimlane("PROJ-1")
  renderBadges()
  await vi.waitFor(() => expect(badgeLabels()).toEqual(["Major", "Open"]))

  issueLink.textContent = "PROJ-2"

  await vi.waitFor(() => expect(badgeLabels()).toEqual(["Normal"]))
})

test("reports a failed request and shows the badges of the other issues", async () => {
  const reportError = vi.fn()
  vi.stubGlobal("reportError", reportError)
  addSwimlane("PROJ-404")
  addSwimlane("PROJ-1")

  renderBadges()

  await vi.waitFor(() => expect(badgeLabels()).toEqual(["Major", "Open"]))
  await vi.waitFor(() => expect(reportError).toHaveBeenCalledOnce())
  expect(reportError.mock.lastCall?.[0]).toMatchObject({
    name: "IssueRequestError",
    message: "Request for issue PROJ-404 failed with status 404"
  })
})

function renderBadges() {
  root = createRoot(document.createElement("div"))
  root.render(<IssueBadges />)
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

function addSubtask(issueId: string) {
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

function badgeClasses() {
  return badges().map(({ className }) => className)
}

function requestedIssueIds() {
  return requests.map(({ issueId }) => issueId)
}

async function youtrackResponse(input: string, init: RequestInit) {
  const { origin, pathname } = new URL(input)
  const [, issueId] = pathname.match(/^\/youtrack\/api\/issues\/(.+)$/) ?? []
  if (origin !== BASE_URL || !issueId) {
    throw new Error(`Unexpected request to ${input}`)
  }

  const authorization = new Headers(init.headers).get("Authorization")
  requests.push({ issueId, authorization })

  const fields = ISSUE_FIELDS[issueId]
  return fields
    ? Response.json({ fields })
    : new Response(null, { status: 404 })
}
