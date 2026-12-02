import { beforeEach, expect, test, vi } from "vitest"

import { PageRequests } from "~/entrypoints/background/page_requests"
import { CONNECTED_PAGE_REQUEST } from "~/utils/page_requests/connected_page_request"
import { ISSUE_REQUEST } from "~/utils/page_requests/issue_request"
import { LATEST_STATE_CHANGE_REQUEST } from "~/utils/page_requests/latest_state_change_request"
import { SUBTASKS_REQUEST } from "~/utils/page_requests/subtasks_request"
import { UNCATEGORIZED_CARDS_REQUEST } from "~/utils/page_requests/uncategorized_cards_request"
import { SettingsStore } from "~/utils/settings/settings_store"

import { FakeMessages } from "../../support/fake_messages"
import { FakeYoutrack } from "../../support/fake_youtrack"

const BASE_URL = "https://first.youtrack.cloud"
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
  await SettingsStore.save({ baseURL: BASE_URL, youtrackToken: "first-token" })
  FakeMessages.sendFrom(BASE_URL)
  new PageRequests(onError).listen()
})

test("answers the page of the YouTrack of the settings that it is connected", async () => {
  expect(await CONNECTED_PAGE_REQUEST.send({})).toBe(true)
})

test.each(OTHER_ORIGINS)(
  "answers a page of %s that it is not connected",
  async (origin) => {
    FakeMessages.sendFrom(origin)

    expect(await CONNECTED_PAGE_REQUEST.send({})).toBe(false)
  }
)

test.each([{ baseURL: "" }, { youtrackToken: "" }])(
  "answers that the page is not connected with the settings %j",
  async (settings) => {
    await SettingsStore.save(settings)

    expect(await CONNECTED_PAGE_REQUEST.send({})).toBe(false)
  }
)

test("requests the issue of a connected page with the token", async () => {
  expect(await ISSUE_REQUEST.send({ issueId: "PROJ-1" })).toMatchObject({
    id: "PROJ-1"
  })
  expect(youtrack.receivedRequests).toEqual([
    { issueId: "PROJ-1", authorization: "Bearer first-token" }
  ])
})

test("requests the latest state change of a connected page", async () => {
  expect(await LATEST_STATE_CHANGE_REQUEST.send({ issueId: "PROJ-1" })).toEqual(
    { stateName: "Open", changedAt: 1 }
  )
})

test.each(
  OTHER_ORIGINS.flatMap((origin) =>
    [ISSUE_REQUEST, LATEST_STATE_CHANGE_REQUEST].map(
      (request) => [origin, request] as const
    )
  )
)("requests nothing for a page of %s", async (origin, request) => {
  FakeMessages.sendFrom(origin)
  const fetch = vi.fn(youtrack.fetch)
  vi.stubGlobal("fetch", fetch)

  await expect(request.send({ issueId: "PROJ-1" })).rejects.toThrow(
    "The settings do not connect"
  )
  expect(fetch).not.toHaveBeenCalled()
  expect(onError).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ name: "PageNotConnectedError" })
  )
})

test.each(["..", ".", "", "../users", "PROJ-1/..", "PROJ", "PROJ 1-1"])(
  "requests nothing for %j, which is no issue",
  async (issueId) => {
    const fetch = vi.fn(youtrack.fetch)
    vi.stubGlobal("fetch", fetch)

    await expect(ISSUE_REQUEST.send({ issueId })).rejects.toMatchObject({
      name: "PageRequestError"
    })
    expect(fetch).not.toHaveBeenCalled()
  }
)

test("requests the subtasks of an issue of a connected page", async () => {
  youtrack.changeIssue("PROJ-1", {
    customFields: [],
    subtasks: {
      issues: [{ idReadable: "PROJ-2", summary: "Second", resolved: null }]
    }
  })

  expect(await SUBTASKS_REQUEST.send({ issueId: "PROJ-1" })).toEqual([
    { issueId: "PROJ-2", summary: "Second", isResolved: false }
  ])
})

test("requests no subtasks for what is no issue", async () => {
  await expect(
    SUBTASKS_REQUEST.send({ issueId: "../users/me" })
  ).rejects.toMatchObject({ name: "PageRequestError" })
  expect(youtrack.receivedRequests).toEqual([])
})

test("requests the uncategorized cards of a board of a connected page", async () => {
  youtrack.changeUncategorizedCards(BOARD, [
    { idReadable: "PROJ-1", resolved: null, parent: { issues: [] } }
  ])

  expect(await UNCATEGORIZED_CARDS_REQUEST.send(BOARD)).toEqual([
    { issueId: "PROJ-1", isResolved: false, parent: null }
  ])
})

test("requests no uncategorized cards for a page of another YouTrack", async () => {
  FakeMessages.sendFrom("https://second.youtrack.cloud")

  await expect(UNCATEGORIZED_CARDS_REQUEST.send(BOARD)).rejects.toThrow(
    "The settings do not connect"
  )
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
  await expect(UNCATEGORIZED_CARDS_REQUEST.send(board)).rejects.toMatchObject({
    name: "PageRequestError"
  })
  expect(youtrack.receivedBoardRequests).toEqual([])
})

test("never answers with the token", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 401 }))

  await expect(ISSUE_REQUEST.send({ issueId: "PROJ-1" })).rejects.toThrow(
    expect.not.objectContaining({
      message: expect.stringContaining("first-token")
    })
  )
  expect(onError).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ name: "TokenRejectedError" })
  )
})
