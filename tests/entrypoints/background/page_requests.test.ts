import { beforeEach, expect, test, vi } from "vitest"
import { browser } from "wxt/browser"

import { PageRequests } from "~/entrypoints/background/page_requests"
import { ISSUE_REQUEST } from "~/utils/page_requests/issue_request"
import { LATEST_STATE_CHANGE_REQUEST } from "~/utils/page_requests/latest_state_change_request"
import { SUBTASKS_REQUEST } from "~/utils/page_requests/subtasks_request"
import { UNCATEGORIZED_CARDS_REQUEST } from "~/utils/page_requests/uncategorized_cards_request"
import { SavedYoutracks } from "~/utils/settings/saved_youtracks"
import { SettingsStore } from "~/utils/settings/settings_store"
import { BaseURL } from "~/utils/youtrack_api/base_url"

import { FakeMessages } from "../../support/fake_messages"
import { FakePageLogin } from "../../support/fake_page_login"
import { FakeYoutrack } from "../../support/fake_youtrack"

const BASE_URL = "https://first.youtrack.cloud"
const PAGE_BASE_URL = new BaseURL(BASE_URL)
const BOARD = { boardId: "153-1", sprintId: "current", filter: "for: me" }
const OTHER_ORIGINS = [
  "https://second.youtrack.cloud",
  "https://first.youtrack.cloud.example.com",
  "http://first.youtrack.cloud",
  "chrome-extension://first-extension",
  undefined
]

const onError = vi.fn<(error: unknown) => void>()
let youtrack: FakeYoutrack

beforeEach(async () => {
  onError.mockReset()
  youtrack = new FakeYoutrack(BASE_URL, {
    "PROJ-1": {
      customFields: [],
      activities: [
        { timestamp: 1, field: { name: "State" }, added: [{ name: "Open" }] }
      ]
    }
  })
  vi.stubGlobal("fetch", youtrack.fetch)
  await SettingsStore.save(
    new SavedYoutracks([{ origin: BASE_URL, youtrackToken: "first-token" }])
  )
  FakePageLogin.signIn("page-token", { expiresIn: 0 })
  FakeMessages.sendFrom(BASE_URL)
  new PageRequests(onError).listen()
})

test("requests the issue of a page of the YouTrack of the settings with the token", async () => {
  expect(
    await ISSUE_REQUEST.send(PAGE_BASE_URL, { issueId: "PROJ-1" })
  ).toMatchObject({ id: "PROJ-1" })
  expect(youtrack.receivedRequests).toEqual([
    { issueId: "PROJ-1", authorization: "Bearer first-token" }
  ])
})

test("requests the latest state change of a page of the YouTrack of the settings", async () => {
  expect(
    await LATEST_STATE_CHANGE_REQUEST.send(PAGE_BASE_URL, { issueId: "PROJ-1" })
  ).toEqual({ stateName: "Open", changedAt: 1 })
})

test.each(
  OTHER_ORIGINS.flatMap((origin) =>
    [ISSUE_REQUEST, LATEST_STATE_CHANGE_REQUEST].map(
      (request) => [origin, request] as const
    )
  )
)(
  "requests nothing for a page of %s, and reports nothing",
  async (origin, request) => {
    FakeMessages.sendFrom(origin)
    const fetch = vi.fn(youtrack.fetch)
    vi.stubGlobal("fetch", fetch)

    await expect(
      request.send(PAGE_BASE_URL, { issueId: "PROJ-1" })
    ).rejects.toThrow("No token is saved")
    expect(fetch).not.toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
  }
)

test.each([
  ["no YouTrack is saved", new SavedYoutracks()],
  [
    "its YouTrack has no token",
    new SavedYoutracks([{ origin: BASE_URL, youtrackToken: "" }])
  ],
  [
    "only another YouTrack has a token",
    new SavedYoutracks([
      { origin: "https://second.youtrack.cloud", youtrackToken: "first-token" }
    ])
  ]
])("requests nothing when %s", async (_, youtracks) => {
  await SettingsStore.save(youtracks)

  await expect(
    ISSUE_REQUEST.send(PAGE_BASE_URL, { issueId: "PROJ-1" })
  ).rejects.toThrow("No token is saved")
  expect(youtrack.receivedRequests).toEqual([])
})

test.each(["..", ".", "", "../users", "PROJ-1/..", "PROJ", "PROJ 1-1"])(
  "requests nothing for %j, which is no issue",
  async (issueId) => {
    const fetch = vi.fn(youtrack.fetch)
    vi.stubGlobal("fetch", fetch)

    await expect(
      sendToServiceWorker("issue", { issueId })
    ).resolves.toMatchObject({ status: "failed" })
    expect(fetch).not.toHaveBeenCalled()
  }
)

test("requests the subtasks of an issue of a page of the YouTrack of the settings", async () => {
  youtrack.changeIssue("PROJ-1", {
    customFields: [],
    subtasks: {
      issues: [{ idReadable: "PROJ-2", summary: "Second", resolved: null }]
    }
  })

  expect(
    await SUBTASKS_REQUEST.send(PAGE_BASE_URL, { issueId: "PROJ-1" })
  ).toEqual([{ issueId: "PROJ-2", summary: "Second", isResolved: false }])
})

test("requests no subtasks for what is no issue", async () => {
  await expect(
    sendToServiceWorker("subtasks", { issueId: "../users/me" })
  ).resolves.toMatchObject({ status: "failed" })
  expect(youtrack.receivedRequests).toEqual([])
})

test("requests the uncategorized cards of a board of a page of the YouTrack of the settings", async () => {
  youtrack.changeUncategorizedCards(BOARD, [
    { idReadable: "PROJ-1", resolved: null, parent: { issues: [] } }
  ])

  expect(await UNCATEGORIZED_CARDS_REQUEST.send(PAGE_BASE_URL, BOARD)).toEqual([
    { issueId: "PROJ-1", isResolved: false, parent: null }
  ])
})

test("requests no uncategorized cards for a page of another YouTrack", async () => {
  FakeMessages.sendFrom("https://second.youtrack.cloud")

  await expect(
    UNCATEGORIZED_CARDS_REQUEST.send(PAGE_BASE_URL, BOARD)
  ).rejects.toThrow("No token is saved")
  expect(youtrack.receivedBoardRequests).toEqual([])
})

test.each([
  { ...BOARD, boardId: "" },
  { ...BOARD, boardId: "../users" },
  { ...BOARD, boardId: "153-1/.." },
  { ...BOARD, sprintId: "" },
  { ...BOARD, sprintId: ".." },
  { ...BOARD, sprintId: "currently" },
  { ...BOARD, sprintId: "155-1?fields=id" }
])("requests nothing for %j, which is no board", async (board) => {
  await expect(
    sendToServiceWorker("uncategorized_cards", board)
  ).resolves.toMatchObject({ status: "failed" })
  expect(youtrack.receivedBoardRequests).toEqual([])
})

test("never answers with the token", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 401 }))

  await expect(
    ISSUE_REQUEST.send(PAGE_BASE_URL, { issueId: "PROJ-1" })
  ).rejects.toThrow(
    expect.not.objectContaining({
      message: expect.stringContaining("first-token")
    })
  )
  expect(onError).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ name: "TokenRejectedError" })
  )
})

function sendToServiceWorker(pageRequest: string, params: object) {
  return browser.runtime.sendMessage({ pageRequest, params })
}
