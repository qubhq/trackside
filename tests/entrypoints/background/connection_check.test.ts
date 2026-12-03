import { beforeEach, expect, test, vi } from "vitest"
import { browser } from "wxt/browser"

import { ConnectionCheck } from "~/entrypoints/background/connection_check"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { SavedYoutracks } from "~/utils/settings/saved_youtracks"
import { SettingsStore } from "~/utils/settings/settings_store"

import { FakeYoutrack } from "../../support/fake_youtrack"

const BASE_URL = "https://first.youtrack.cloud"
const NAME = "First extension"
const SECOND_URL = "https://second.youtrack.cloud"
const SAVED_YOUTRACKS = new SavedYoutracks([
  { origin: BASE_URL, youtrackToken: "first-token" }
])
const USER = { fullName: "First User", avatarUrl: "/hub/avatar/1" }

let connectionCheck: ConnectionCheck
let youtrack: FakeYoutrack

beforeEach(async () => {
  vi.spyOn(browser.runtime, "getManifest").mockReturnValue({
    manifest_version: 3,
    name: NAME,
    version: "1"
  })
  youtrack = new FakeYoutrack(BASE_URL, {})
  vi.stubGlobal("fetch", vi.fn(youtrack.fetch))
  await SettingsStore.save(SAVED_YOUTRACKS)
  connectionCheck = new ConnectionCheck()
})

test("shows on the icon that the token is rejected", async () => {
  await connectionCheck.run()

  expect(await icon()).toEqual({
    text: "!",
    title: `${NAME}: YouTrack rejected the token of first.youtrack.cloud`
  })
})

test("shows the error on the icon in the error color of YouTrack", async () => {
  const setColor = vi.spyOn(browser.action, "setBadgeBackgroundColor")

  await connectionCheck.run()

  expect(setColor).toHaveBeenCalledWith(
    expect.objectContaining({ color: "#cc3645" })
  )
})

test("shows on the icon that there is no YouTrack at the address", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 404 }))

  await connectionCheck.run()

  expect(await icon()).toEqual({
    text: "!",
    title: `${NAME}: There is no YouTrack at ${BASE_URL}`
  })
})

test("shows nothing on the icon while the settings connect", async () => {
  youtrack.addUser("first-token", USER)

  await connectionCheck.run()

  expect(await icon()).toEqual({ text: "", title: NAME })
})

test("shows nothing on the icon once the settings connect again", async () => {
  await connectionCheck.run()
  youtrack.addUser("first-token", USER)

  await connectionCheck.run()

  expect(await icon()).toEqual({ text: "", title: NAME })
})

test.each([
  [
    "no YouTrack has a token",
    () =>
      SettingsStore.save(
        new SavedYoutracks([{ origin: BASE_URL, youtrackToken: "" }])
      )
  ],
  [
    "the feature is turned off",
    () => FeatureSwitchesStore.save("toolbar_connection_error", false)
  ]
])(
  "shows nothing on the icon, and requests nothing, when %s",
  async (_, change) => {
    await connectionCheck.run()
    vi.mocked(fetch).mockClear()
    await change()

    await connectionCheck.run()

    expect(await icon()).toEqual({ text: "", title: NAME })
    expect(fetch).not.toHaveBeenCalled()
  }
)

test.each([
  [
    "no response arrives",
    () => Promise.reject(new TypeError("Failed to fetch"))
  ],
  [
    "YouTrack is out of order",
    () => Promise.resolve(new Response(null, { status: 500 }))
  ]
])("rejects, and leaves the icon as it is, when %s", async (_, respond) => {
  await connectionCheck.run()
  vi.stubGlobal("fetch", respond)

  await expect(connectionCheck.run()).rejects.toBeInstanceOf(Error)

  expect((await icon()).text).toBe("!")
})

test("shows the rejected token of any YouTrack, and names it", async () => {
  const second = new FakeYoutrack(SECOND_URL, {})
  youtrack.addUser("first-token", USER)
  vi.stubGlobal("fetch", (input: URL, init: RequestInit) =>
    input.origin === SECOND_URL
      ? second.fetch(input, init)
      : youtrack.fetch(input, init)
  )
  await SettingsStore.save(
    new SavedYoutracks([
      { origin: BASE_URL, youtrackToken: "first-token" },
      { origin: SECOND_URL, youtrackToken: "second-token" }
    ])
  )

  await connectionCheck.run()

  expect(await icon()).toEqual({
    text: "!",
    title: `${NAME}: YouTrack rejected the token of second.youtrack.cloud`
  })
})

test("shows a rejected token although another YouTrack cannot be reached", async () => {
  vi.stubGlobal("fetch", (input: URL, init: RequestInit) =>
    input.origin === SECOND_URL
      ? Promise.reject(new TypeError("Failed to fetch"))
      : youtrack.fetch(input, init)
  )
  await SettingsStore.save(
    new SavedYoutracks([
      { origin: SECOND_URL, youtrackToken: "second-token" },
      { origin: BASE_URL, youtrackToken: "first-token" }
    ])
  )

  await connectionCheck.run()

  expect(await icon()).toEqual({
    text: "!",
    title: `${NAME}: YouTrack rejected the token of first.youtrack.cloud`
  })
})

test("shows the outcome of the latest check, whichever ends last", async () => {
  const firstResponse = Promise.withResolvers<Response>()
  vi.mocked(fetch).mockReturnValueOnce(firstResponse.promise)
  youtrack.addUser("first-token", USER)

  const firstRun = connectionCheck.run()
  await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce())
  await connectionCheck.run()
  firstResponse.resolve(new Response(null, { status: 401 }))
  await firstRun

  expect(await icon()).toEqual({ text: "", title: NAME })
})

async function icon() {
  return {
    text: await browser.action.getBadgeText({}),
    title: await browser.action.getTitle({})
  }
}
