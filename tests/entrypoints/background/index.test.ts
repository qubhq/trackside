import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { browser } from "wxt/browser"

import background from "~/entrypoints/background"
import { ConnectionCheckRequest } from "~/utils/connection/connection_check_request"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { SettingsStore } from "~/utils/settings/settings_store"
import { YoutrackClient } from "~/utils/youtrack_api/youtrack_client"

import { FakeOmnibox } from "../../support/fake_omnibox"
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
  await SettingsStore.save({ baseURL: BASE_URL, youtrackToken: "first-token" })
})

afterEach(() => {
  vi.useRealTimers()
})

test("checks the connection once when it starts", async () => {
  const currentUser = vi.spyOn(YoutrackClient.prototype, "currentUser")

  background.main()

  await vi.waitFor(() => expect(currentUser).toHaveBeenCalledOnce())
})

test.each<[string, () => Promise<void>]>([
  [
    "the settings change",
    () => SettingsStore.save({ youtrackToken: "second-token" })
  ],
  [
    "a feature is switched",
    () => FeatureSwitchesStore.save("swimlane_state", false)
  ],
  ["a page asks for it", async () => ConnectionCheckRequest.send()]
])("checks the connection again when %s", async (_, change) => {
  const currentUser = vi
    .spyOn(YoutrackClient.prototype, "currentUser")
    .mockResolvedValue(USER)
  background.main()
  await vi.waitFor(() => expect(currentUser).toHaveBeenCalledOnce())

  await change()

  await vi.waitFor(() => expect(currentUser).toHaveBeenCalledTimes(2))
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

test.each(["", "first.youtrack.cloud"])(
  "opens the settings when the base URL is %j",
  async (baseURL) => {
    const open = vi.spyOn(browser.tabs, "update").mockResolvedValue()
    await SettingsStore.save({ baseURL })
    background.main()

    omnibox.enter("PROJ-1", "currentTab")

    await vi.waitFor(() =>
      expect(open).toHaveBeenCalledExactlyOnceWith({
        url: browser.runtime.getURL("/popup.html")
      })
    )
  }
)

test.each(["baseURL", "youtrackToken"])(
  "searches for nothing until the %s setting is stored",
  async (name) => {
    vi.useFakeTimers({ toFake: ["setTimeout"] })
    const read = vi.spyOn(SettingsStore, "read")
    const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
    await SettingsStore.save({
      baseURL: BASE_URL,
      youtrackToken: "first-token",
      [name]: ""
    })
    background.main()

    const suggest = omnibox.type("first")
    await vi.runAllTimersAsync()

    await vi.waitFor(() => expect(read).toHaveResolved())
    expect(suggest).not.toHaveBeenCalled()
    expect(youtrack.receivedQueries).toEqual([])
    expect(reportError).not.toHaveBeenCalled()
  }
)
