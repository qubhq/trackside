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

test("reads the settings that earlier versions stored", async () => {
  await browser.storage.sync.set(STORED_SETTINGS)

  expect(await SettingsStore.read()).toEqual(SETTINGS)
})

test("reads settings that are not stored as empty", async () => {
  expect(await SettingsStore.read()).toEqual({ baseURL: "", youtrackToken: "" })
})

test("reads a malformed setting as empty and reports it", async () => {
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  await browser.storage.sync.set({ ...STORED_SETTINGS, base_url: "not JSON" })

  expect(await SettingsStore.read()).toEqual({ ...SETTINGS, baseURL: "" })
  expect(reportError).toHaveBeenCalledOnce()
})

test("reads a stored value that is not text as empty", async () => {
  await browser.storage.sync.set({ ...STORED_SETTINGS, base_url: "null" })

  expect(await SettingsStore.read()).toEqual({ ...SETTINGS, baseURL: "" })
})

test("stores settings in the format that earlier versions read", async () => {
  await SettingsStore.save(SETTINGS)

  expect(await browser.storage.sync.get()).toEqual(STORED_SETTINGS)
})

test("leaves the other setting as it is stored", async () => {
  await browser.storage.sync.set(STORED_SETTINGS)

  await SettingsStore.save({ youtrackToken: "" })

  expect(await SettingsStore.read()).toEqual({ ...SETTINGS, youtrackToken: "" })
})

test("stores both settings in one change", async () => {
  const onChanged = vi.fn()
  browser.storage.sync.onChanged.addListener(onChanged)

  await SettingsStore.save(SETTINGS)

  expect(onChanged).toHaveBeenCalledOnce()
})

test("emits the stored settings, then the settings after a change", async () => {
  await browser.storage.sync.set(STORED_SETTINGS)
  const onSettings = vi.fn()

  SettingsStore.watch(onSettings)
  await vi.waitFor(() => expect(onSettings).toHaveBeenLastCalledWith(SETTINGS))
  await SettingsStore.save({ ...SETTINGS, youtrackToken: "second-token" })

  await vi.waitFor(() =>
    expect(onSettings).toHaveBeenLastCalledWith({
      ...SETTINGS,
      youtrackToken: "second-token"
    })
  )
})

test("reports settings that cannot be read and emits the settings after a change", async () => {
  const readError = new Error("The storage cannot be read.")
  vi.spyOn(browser.storage.sync, "get").mockRejectedValueOnce(readError)
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  const onSettings = vi.fn()

  SettingsStore.watch(onSettings)
  await vi.waitFor(() =>
    expect(reportError).toHaveBeenCalledExactlyOnceWith(readError)
  )
  await SettingsStore.save(SETTINGS)

  await vi.waitFor(() =>
    expect(onSettings).toHaveBeenCalledExactlyOnceWith(SETTINGS)
  )
})

test("emits nothing when something else than a setting is stored", async () => {
  const onSettings = vi.fn()
  SettingsStore.watch(onSettings)
  await vi.waitFor(() => expect(onSettings).toHaveBeenCalledOnce())

  await browser.storage.sync.set({ not_a_setting: true })
  await SettingsStore.save(SETTINGS)

  await vi.waitFor(() => expect(onSettings).toHaveBeenLastCalledWith(SETTINGS))
  expect(onSettings).toHaveBeenCalledTimes(2)
})

test("emits nothing after the watch ends", async () => {
  const onSettings = vi.fn()
  const endWatch = SettingsStore.watch(onSettings)
  await vi.waitFor(() => expect(onSettings).toHaveBeenCalledOnce())

  endWatch()
  await SettingsStore.save({ ...SETTINGS, youtrackToken: "second-token" })

  expect(onSettings).toHaveBeenCalledOnce()
})

test("ends the watch of a content script that lost the extension APIs", async () => {
  const onSettings = vi.fn()
  const endWatch = SettingsStore.watch(onSettings)
  await vi.waitFor(() => expect(onSettings).toHaveBeenCalledOnce())
  vi.spyOn(browser, "storage", "get").mockReturnValue(undefined!)

  expect(endWatch).not.toThrow()
})
