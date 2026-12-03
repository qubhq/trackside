import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { browser } from "wxt/browser"
import { fakeBrowser } from "wxt/testing/fake-browser"

import background from "~/entrypoints/background"
import { ConnectionCheck } from "~/entrypoints/background/connection_check"
import { ConnectionCheckRequest } from "~/utils/connection/connection_check_request"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { ISSUE_REQUEST } from "~/utils/page_requests/issue_request"
import { SavedYoutracks } from "~/utils/settings/saved_youtracks"
import { SettingsChange } from "~/utils/settings/settings_change"
import { SettingsStore } from "~/utils/settings/settings_store"
import { BaseURL } from "~/utils/youtrack_api/base_url"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

import { FakeMessages } from "../../support/fake_messages"
import { FakeOmnibox } from "../../support/fake_omnibox"
import { FakePageLogin } from "../../support/fake_page_login"
import { FakeYoutrack } from "../../support/fake_youtrack"

const BASE_URL = "https://first.youtrack.cloud"
const USER = { name: "First User", avatarURL: "/hub/avatar/1" }

let omnibox: FakeOmnibox
let youtrack: FakeYoutrack

beforeEach(async () => {
  omnibox = new FakeOmnibox()
  Object.assign(browser, { omnibox: omnibox.api })
  vi.spyOn(browser.runtime, "getManifest").mockReturnValue({
    manifest_version: 3,
    name: "First extension",
    version: "1"
  })
  youtrack = new FakeYoutrack(BASE_URL, {})
  youtrack.addUser("first-token", {
    fullName: "First User",
    avatarUrl: "/hub/avatar/1"
  })
  youtrack.addSearch("first", [{ idReadable: "PROJ-1", summary: null }])
  youtrack.addSearch("first words", [{ idReadable: "PROJ-2", summary: null }])
  vi.stubGlobal("fetch", youtrack.fetch)
  vi.spyOn(browser.storage.local, "setAccessLevel").mockResolvedValue()
  FakeMessages.sendFrom(BASE_URL)
  FakeMessages.openTab(BASE_URL)
  await SettingsStore.save(
    new SavedYoutracks([{ origin: BASE_URL, youtrackToken: "first-token" }])
  )
})

afterEach(() => {
  vi.useRealTimers()
})

test.each<[string, () => unknown]>([
  [
    "the extension is installed",
    () => fakeBrowser.runtime.onInstalled.trigger({ reason: "install" })
  ],
  ["the browser starts", () => fakeBrowser.runtime.onStartup.trigger()],
  [
    "the settings change",
    () =>
      SettingsStore.save(
        new SavedYoutracks([
          { origin: BASE_URL, youtrackToken: "second-token" }
        ])
      )
  ],
  [
    "the errors on the icon are turned on",
    () => FeatureSwitchesStore.save("toolbar_connection_error", true)
  ],
  ["a page asks for it", () => ConnectionCheckRequest.send()]
])("checks the connection once when %s", async (_, event) => {
  const currentUser = vi
    .spyOn(YoutrackClient.prototype, "currentUser")
    .mockResolvedValue(USER)
  background.main()

  await event()

  await vi.waitFor(() => expect(currentUser).toHaveBeenCalledOnce())
})

test("checks no connection when the service worker starts", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
  const run = vi.spyOn(ConnectionCheck.prototype, "run")

  background.main()
  await vi.runAllTimersAsync()

  expect(run).not.toHaveBeenCalled()
})

test.each<[string, () => unknown]>([
  [
    "another feature is turned",
    () => FeatureSwitchesStore.save("swimlane_state", false)
  ],
  [
    "something else is stored",
    () => browser.storage.sync.set({ something_else: true })
  ]
])("checks no connection when %s", async (_, event) => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
  const run = vi.spyOn(ConnectionCheck.prototype, "run")
  background.main()

  await event()
  await vi.runAllTimersAsync()

  expect(run).not.toHaveBeenCalled()
})

test("removes the error from the icon when it is turned off", async () => {
  await browser.action.setBadgeText({ text: "!" })
  background.main()

  await FeatureSwitchesStore.save("toolbar_connection_error", false)

  await vi.waitFor(async () =>
    expect(await browser.action.getBadgeText({})).toBe("")
  )
})

test("checks the connection once for requests that come together", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
  const currentUser = vi
    .spyOn(YoutrackClient.prototype, "currentUser")
    .mockResolvedValue(USER)
  background.main()

  for (let i = 0; i < 3; i += 1) ConnectionCheckRequest.send()
  await vi.runAllTimersAsync()

  await vi.waitFor(() => expect(currentUser).toHaveBeenCalled())
  expect(currentUser).toHaveBeenCalledOnce()
})

test("reports a check that fails", async () => {
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  const networkError = new TypeError("Failed to fetch")
  vi.spyOn(YoutrackClient.prototype, "currentUser").mockRejectedValue(
    networkError
  )

  background.main()

  ConnectionCheckRequest.send()

  await vi.waitFor(() =>
    expect(reportError).toHaveBeenCalledExactlyOnceWith(networkError)
  )
})

test("names what Enter does with a text", () => {
  background.main()

  expect(omnibox.defaultDescription).toBe("Open or search YouTrack for %s")
})

test("suggests the issues of the last text, once typing pauses", async () => {
  background.main()

  const firstSuggest = omnibox.type("first")
  const lastSuggest = omnibox.type("first words")

  await vi.waitFor(() =>
    expect(lastSuggest).toHaveBeenCalledExactlyOnceWith([
      { content: "PROJ-2", description: "<url>PROJ-2</url>" }
    ])
  )
  expect(firstSuggest).not.toHaveBeenCalled()
  expect(youtrack.receivedQueries).toEqual(["first words"])
})

test("reports a search that fails", async () => {
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  youtrack.deleteUser("first-token")
  background.main()

  omnibox.type("first")

  await vi.waitFor(() =>
    expect(reportError).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ name: "TokenRejectedError" })
    )
  )
})

test("shows on the icon that the token of a search is rejected", async () => {
  vi.spyOn(globalThis, "reportError").mockReturnValue()
  youtrack.deleteUser("first-token")
  background.main()

  omnibox.type("first")

  await vi.waitFor(async () =>
    expect(await browser.action.getBadgeText({})).toBe("!")
  )
})

test("checks no connection when a search fails for another reason", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  const run = vi.spyOn(ConnectionCheck.prototype, "run")
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")))
  background.main()

  omnibox.type("first")
  await vi.runAllTimersAsync()
  await vi.waitFor(() => expect(reportError).toHaveBeenCalledOnce())
  await vi.runAllTimersAsync()

  expect(run).not.toHaveBeenCalled()
})

test.each([
  ["currentTab", "update", { url: `${BASE_URL}/issue/PROJ-1` }],
  ["newForegroundTab", "create", { url: `${BASE_URL}/issue/PROJ-1` }],
  [
    "newBackgroundTab",
    "create",
    { url: `${BASE_URL}/issue/PROJ-1`, active: false }
  ]
] as const)(
  "opens the page of a text in the %s",
  async (disposition, method, tab) => {
    const open = vi.spyOn(browser.tabs, method).mockResolvedValue()
    background.main()

    omnibox.enter("PROJ-1", disposition)

    await vi.waitFor(() => expect(open).toHaveBeenCalledExactlyOnceWith(tab))
  }
)

test("opens the settings when the address bar search is turned off", async () => {
  const open = vi.spyOn(browser.tabs, "update").mockResolvedValue()
  await FeatureSwitchesStore.save("address_bar_search", false)
  background.main()

  omnibox.enter("PROJ-1", "currentTab")

  await vi.waitFor(() =>
    expect(open).toHaveBeenCalledExactlyOnceWith({
      url: browser.runtime.getURL("/popup.html")
    })
  )
})

test("searches for nothing when the address bar search is turned off", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout"] })
  const read = vi.spyOn(FeatureSwitchesStore, "read")
  await FeatureSwitchesStore.save("address_bar_search", false)
  background.main()

  const suggest = omnibox.type("first")
  await vi.runAllTimersAsync()

  await vi.waitFor(() => expect(read).toHaveResolved())
  expect(suggest).not.toHaveBeenCalled()
  expect(youtrack.receivedQueries).toEqual([])
})

test("opens the settings when no YouTrack is saved", async () => {
  const open = vi.spyOn(browser.tabs, "update").mockResolvedValue()
  await SettingsStore.save(new SavedYoutracks())
  background.main()

  omnibox.enter("PROJ-1", "currentTab")

  await vi.waitFor(() =>
    expect(open).toHaveBeenCalledExactlyOnceWith({
      url: browser.runtime.getURL("/popup.html")
    })
  )
})

test.each([
  ["no YouTrack is saved", new SavedYoutracks()],
  [
    "the YouTrack has no token",
    new SavedYoutracks([{ origin: BASE_URL, youtrackToken: "" }])
  ]
])(
  "suggests no issue, and searches for nothing, while %s",
  async (_, youtracks) => {
    vi.useFakeTimers({ toFake: ["setTimeout"] })
    const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
    await SettingsStore.save(youtracks)
    background.main()

    const suggest = omnibox.type("first")
    await vi.runAllTimersAsync()

    await vi.waitFor(() => expect(suggest).toHaveBeenCalledExactlyOnceWith([]))
    expect(youtrack.receivedQueries).toEqual([])
    expect(reportError).not.toHaveBeenCalled()
  }
)

test("keeps the settings from pages, then moves the synced settings here, then into the list", async () => {
  const keepFromPages = vi.spyOn(SettingsStore, "keepFromPages")
  const moveOutOfSync = vi.spyOn(SettingsStore, "moveOutOfSync")
  const moveIntoList = vi.spyOn(SettingsStore, "moveIntoList")

  background.main()

  await vi.waitFor(() => expect(moveIntoList).toHaveResolved())
  expect(keepFromPages).toHaveBeenCalledBefore(moveOutOfSync)
  expect(moveOutOfSync).toHaveBeenCalledBefore(moveIntoList)
})

test("moves no synced settings here that it cannot keep from pages", async () => {
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  const accessError = new Error("The access level cannot be set.")
  vi.spyOn(SettingsStore, "keepFromPages").mockRejectedValue(accessError)
  const moveOutOfSync = vi.spyOn(SettingsStore, "moveOutOfSync")

  background.main()

  await vi.waitFor(() =>
    expect(reportError).toHaveBeenCalledExactlyOnceWith(accessError)
  )
  expect(moveOutOfSync).not.toHaveBeenCalled()
})

test("tells the pages that the settings changed", async () => {
  const onChange = vi.fn()
  SettingsChange.listen(onChange)
  background.main()

  await SettingsStore.save(
    new SavedYoutracks([{ origin: BASE_URL, youtrackToken: "second-token" }])
  )

  await vi.waitFor(() => expect(onChange).toHaveBeenCalledOnce())
})

test.each([
  [401, "!"],
  [404, ""]
])(
  "shows on the icon, when the issue of a page fails with status %s, %j",
  async (status, badgeText) => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
    vi.spyOn(globalThis, "reportError").mockReturnValue()
    youtrack.deleteUser("first-token")
    vi.stubGlobal("fetch", async () => new Response(null, { status }))
    FakePageLogin.signIn("page-token", { expiresIn: 0 })
    background.main()

    await expect(
      ISSUE_REQUEST.send(new BaseURL(BASE_URL), { issueId: "PROJ-1" })
    ).rejects.toMatchObject({ name: "PageRequestError" })
    await vi.runAllTimersAsync()

    await vi.waitFor(async () =>
      expect(await browser.action.getBadgeText({})).toBe(badgeText)
    )
  }
)
