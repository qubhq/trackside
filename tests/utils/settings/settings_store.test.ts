import { expect, test, vi } from "vitest"
import { browser } from "wxt/browser"

import { SavedYoutracks } from "~/utils/settings/saved_youtracks"
import { SettingsStore } from "~/utils/settings/settings_store"

const FIRST_ORIGIN = "https://first.youtrack.cloud"
const SECOND_ORIGIN = "https://second.youtrack.cloud"

const LEGACY_SETTINGS = {
  base_url: `"${FIRST_ORIGIN}/youtrack/agiles/1-2/current"`,
  youtrack_token: '"first-token"'
}

const YOUTRACKS = [
  { origin: FIRST_ORIGIN, youtrackToken: "first-token" },
  { origin: SECOND_ORIGIN, youtrackToken: "" }
]

test("reads the YouTracks that were saved, in their order", async () => {
  await SettingsStore.save(new SavedYoutracks(YOUTRACKS))

  expect((await SettingsStore.read()).all).toEqual(YOUTRACKS)
})

test("reads no YouTrack when none is saved", async () => {
  expect((await SettingsStore.read()).all).toEqual([])
})

test("reads no YouTrack, and reports it, from what is no list", async () => {
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  await browser.storage.local.set({ youtracks: "first" })

  expect((await SettingsStore.read()).all).toEqual([])
  expect(reportError).toHaveBeenCalledOnce()
})

test.each([
  [
    "an address that is no YouTrack Cloud",
    { origin: "https://example.com", youtrackToken: "" }
  ],
  ["a YouTrack without a token", { origin: SECOND_ORIGIN }]
])(
  "reads the other YouTracks, and reports %s",
  async (_, malformedYoutrack) => {
    const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
    await browser.storage.local.set({
      youtracks: [YOUTRACKS[0], malformedYoutrack]
    })

    expect((await SettingsStore.read()).all).toEqual([YOUTRACKS[0]])
    expect(reportError).toHaveBeenCalledOnce()
  }
)

test("saves every YouTrack in one change, where it is not synced", async () => {
  const onChanged = vi.fn()
  browser.storage.local.onChanged.addListener(onChanged)

  await SettingsStore.save(new SavedYoutracks(YOUTRACKS))

  expect(onChanged).toHaveBeenCalledOnce()
  expect(await browser.storage.sync.get()).toEqual({})
})

test("calls the listener for a change of the YouTracks, and for nothing else that is stored", async () => {
  const onChange = vi.fn()
  SettingsStore.listen(onChange)

  await browser.storage.local.set({ not_a_setting: true })
  await browser.storage.sync.set({ not_a_setting: true })
  await SettingsStore.save(new SavedYoutracks(YOUTRACKS))

  expect(onChange).toHaveBeenCalledOnce()
})

test("keeps the settings from content scripts", async () => {
  const setAccessLevel = vi
    .spyOn(browser.storage.local, "setAccessLevel")
    .mockResolvedValue()

  await SettingsStore.keepFromPages()

  expect(setAccessLevel).toHaveBeenCalledExactlyOnceWith({
    accessLevel: "TRUSTED_CONTEXTS"
  })
})

test("moves the address and the token of an earlier version into the list, as its YouTrack", async () => {
  await browser.storage.local.set(LEGACY_SETTINGS)

  await SettingsStore.moveIntoList()

  expect((await SettingsStore.read()).all).toEqual([
    { origin: FIRST_ORIGIN, youtrackToken: "first-token" }
  ])
  expect(await browser.storage.local.get(Object.keys(LEGACY_SETTINGS))).toEqual(
    {}
  )
})

test("moves an address of an earlier version without a token", async () => {
  await browser.storage.local.set({ base_url: `"${FIRST_ORIGIN}"` })

  await SettingsStore.moveIntoList()

  expect((await SettingsStore.read()).all).toEqual([
    { origin: FIRST_ORIGIN, youtrackToken: "" }
  ])
})

test.each<[string, Record<string, string>]>([
  ["no address", { youtrack_token: '"first-token"' }],
  [
    "an address that is no YouTrack Cloud",
    { base_url: '"https://example.com"' }
  ]
])("forgets the settings of an earlier version with %s", async (_, legacy) => {
  await browser.storage.local.set(legacy)

  await SettingsStore.moveIntoList()

  expect(await browser.storage.local.get()).toEqual({})
})

test("keeps the list, and forgets the settings of an earlier version, when both are stored", async () => {
  await SettingsStore.save(new SavedYoutracks(YOUTRACKS))
  await browser.storage.local.set(LEGACY_SETTINGS)

  await SettingsStore.moveIntoList()

  expect((await SettingsStore.read()).all).toEqual(YOUTRACKS)
  expect(await browser.storage.local.get(Object.keys(LEGACY_SETTINGS))).toEqual(
    {}
  )
})

test("stores and removes nothing when no setting of an earlier version is stored", async () => {
  const onChanged = vi.fn()
  browser.storage.local.onChanged.addListener(onChanged)

  await SettingsStore.moveIntoList()

  expect(onChanged).not.toHaveBeenCalled()
})

test("moves the settings that earlier versions synced, and then into the list", async () => {
  await browser.storage.sync.set(LEGACY_SETTINGS)

  await SettingsStore.moveOutOfSync()
  await SettingsStore.moveIntoList()

  expect((await SettingsStore.read()).all).toEqual([
    { origin: FIRST_ORIGIN, youtrackToken: "first-token" }
  ])
  expect(await browser.storage.sync.get()).toEqual({})
})

test("never joins a synced token to the address of this browser", async () => {
  await browser.storage.local.set({ base_url: `"${SECOND_ORIGIN}"` })
  await browser.storage.sync.set(LEGACY_SETTINGS)

  await SettingsStore.moveOutOfSync()

  expect(await browser.storage.local.get()).toEqual({
    base_url: `"${SECOND_ORIGIN}"`
  })
  expect(await browser.storage.sync.get()).toEqual({})
})

test("keeps the synced settings when they cannot be stored here", async () => {
  await browser.storage.sync.set(LEGACY_SETTINGS)
  vi.spyOn(browser.storage.local, "set").mockRejectedValueOnce(
    new Error("The storage is full.")
  )

  await expect(SettingsStore.moveOutOfSync()).rejects.toThrow(
    "The storage is full."
  )

  expect(await browser.storage.sync.get()).toEqual(LEGACY_SETTINGS)
})

test("leaves everything else that is synced", async () => {
  await browser.storage.sync.set({ ...LEGACY_SETTINGS, something_else: true })

  await SettingsStore.moveOutOfSync()

  expect(await browser.storage.sync.get()).toEqual({ something_else: true })
})

test("stores and removes nothing when no setting is synced", async () => {
  const onChanged = vi.fn()
  browser.storage.local.onChanged.addListener(onChanged)
  browser.storage.sync.onChanged.addListener(onChanged)

  await SettingsStore.moveOutOfSync()

  expect(onChanged).not.toHaveBeenCalled()
})
