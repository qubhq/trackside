import { expect, test, vi } from "vitest"
import { browser } from "wxt/browser"

import { SettingsStore } from "~/utils/settings/settings_store"

const STORED_SETTINGS = {
  base_url: '"https://first.youtrack.cloud/"',
  youtrack_token: '"first-token"'
}

const SETTINGS = {
  baseURL: "https://first.youtrack.cloud/",
  youtrackToken: "first-token"
}

test("reads the settings in the format that earlier versions stored", async () => {
  await browser.storage.local.set(STORED_SETTINGS)

  expect(await SettingsStore.read()).toEqual(SETTINGS)
})

test("reads settings that are not stored as empty", async () => {
  expect(await SettingsStore.read()).toEqual({ baseURL: "", youtrackToken: "" })
})

test("reads a malformed setting as empty and reports it", async () => {
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  await browser.storage.local.set({ ...STORED_SETTINGS, base_url: "not JSON" })

  expect(await SettingsStore.read()).toEqual({ ...SETTINGS, baseURL: "" })
  expect(reportError).toHaveBeenCalledOnce()
})

test("reads a stored value that is not text as empty", async () => {
  await browser.storage.local.set({ ...STORED_SETTINGS, base_url: "null" })

  expect(await SettingsStore.read()).toEqual({ ...SETTINGS, baseURL: "" })
})

test("stores settings in the format that earlier versions read", async () => {
  await SettingsStore.save(SETTINGS)

  expect(await browser.storage.local.get()).toEqual(STORED_SETTINGS)
})

test("leaves the other setting as it is stored", async () => {
  await browser.storage.local.set(STORED_SETTINGS)

  await SettingsStore.save({ youtrackToken: "" })

  expect(await SettingsStore.read()).toEqual({ ...SETTINGS, youtrackToken: "" })
})

test("stores both settings in one change", async () => {
  const onChanged = vi.fn()
  browser.storage.local.onChanged.addListener(onChanged)

  await SettingsStore.save(SETTINGS)

  expect(onChanged).toHaveBeenCalledOnce()
})

test("stores nothing where it is synced", async () => {
  await SettingsStore.save(SETTINGS)

  expect(await browser.storage.sync.get()).toEqual({})
})

test("calls the listener once for a change of both settings", async () => {
  const onChange = vi.fn()
  SettingsStore.listen(onChange)

  await SettingsStore.save(SETTINGS)

  expect(onChange).toHaveBeenCalledOnce()
})

test("calls the listener for nothing else that is stored", async () => {
  const onChange = vi.fn()
  SettingsStore.listen(onChange)

  await browser.storage.local.set({ not_a_setting: true })
  await browser.storage.sync.set({ not_a_setting: true })

  expect(onChange).not.toHaveBeenCalled()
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

test("moves the settings that earlier versions synced", async () => {
  await browser.storage.sync.set(STORED_SETTINGS)

  await SettingsStore.moveOutOfSync()

  expect(await SettingsStore.read()).toEqual(SETTINGS)
  expect(await browser.storage.sync.get()).toEqual({})
})

test("never joins a synced token to the base URL of this browser", async () => {
  await SettingsStore.save({ baseURL: "https://second.youtrack.cloud" })
  await browser.storage.sync.set(STORED_SETTINGS)

  await SettingsStore.moveOutOfSync()

  expect(await SettingsStore.read()).toEqual({
    baseURL: "https://second.youtrack.cloud",
    youtrackToken: ""
  })
  expect(await browser.storage.sync.get()).toEqual({})
})

test("keeps the synced settings when they cannot be stored here", async () => {
  await browser.storage.sync.set(STORED_SETTINGS)
  vi.spyOn(browser.storage.local, "set").mockRejectedValueOnce(
    new Error("The storage is full.")
  )

  await expect(SettingsStore.moveOutOfSync()).rejects.toThrow(
    "The storage is full."
  )

  expect(await browser.storage.sync.get()).toEqual(STORED_SETTINGS)
})

test("leaves everything else that is synced", async () => {
  await browser.storage.sync.set({ ...STORED_SETTINGS, something_else: true })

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
