import { createRoot, type Root } from "react-dom/client"
import { unload } from "swr"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { page } from "vitest/browser"
import { browser, type Browser } from "wxt/browser"

import { Popup } from "~/entrypoints/popup/popup"
import { SettingsDraft } from "~/entrypoints/popup/settings_draft"
import { SettingsDraftStore } from "~/entrypoints/popup/settings_draft_store"
import { SettingsStore } from "~/utils/settings/settings_store"

import { FakeYoutrack } from "../../support/fake_youtrack"

const STORED_SETTINGS = {
  baseURL: "https://first.youtrack.cloud",
  youtrackToken: "first-token"
}

const MANIFEST: Browser.runtime.ManifestV3 = {
  manifest_version: 3,
  name: "First name",
  version: "1"
}

const EMPTY_SETTINGS = { baseURL: "", youtrackToken: "" }

const OPEN_URL = "https://open.youtrack.cloud/youtrack/agiles/1-2/current"

const baseURLInput = page.getByLabelText("YouTrack address")
const tokenInput = page.getByLabelText("Permanent token")
const saveButton = page.getByRole("button", { name: "Save" })
const message = page.getByRole("status", { name: "Settings" })

let root: Root

beforeEach(async () => {
  const youtrack = new FakeYoutrack(STORED_SETTINGS.baseURL, {})
  youtrack.addUser(STORED_SETTINGS.youtrackToken, {
    fullName: "First user",
    avatarUrl: "/avatar/1"
  })
  vi.stubGlobal("fetch", youtrack.fetch)
  await browser.windows.create({ focused: true })
  vi.spyOn(browser.runtime, "getManifest").mockReturnValue(MANIFEST)
  await SettingsStore.save(STORED_SETTINGS)
  const container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  root.unmount()
  document.body.replaceChildren()
  unload({ revalidate: false })
})

test("shows the name of the extension", async () => {
  root.render(<Popup />)

  await expect
    .element(page.getByRole("heading"))
    .toHaveTextContent(MANIFEST.name)
})

test("shows the form, which cannot be changed, until the settings are read", async () => {
  const { promise: stored, resolve: finishRead } =
    Promise.withResolvers<typeof STORED_SETTINGS>()
  vi.spyOn(SettingsStore, "read").mockReturnValueOnce(stored)

  root.render(<Popup />)

  await expect.element(baseURLInput).toHaveAttribute("readonly")
  await expect.element(tokenInput).toHaveAttribute("readonly")
  await expect.element(saveButton).toBeDisabled()
  await expect.element(message).toBeEmptyDOMElement()
  finishRead(STORED_SETTINGS)
  await expect.element(baseURLInput).toHaveValue(STORED_SETTINGS.baseURL)
  await expect.element(tokenInput).toHaveValue(STORED_SETTINGS.youtrackToken)
  await expect.element(baseURLInput).not.toHaveAttribute("readonly")
  await expect.element(tokenInput).not.toHaveAttribute("readonly")
  await expect.element(saveButton).toBeEnabled()
})

test("shows that the settings cannot be read, and reports why", async () => {
  const readError = new Error("The storage cannot be read.")
  vi.spyOn(browser.storage.sync, "get").mockRejectedValueOnce(readError)
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()

  root.render(<Popup />)

  await expect
    .element(message)
    .toHaveTextContent("The settings could not be read. Open this popup again.")
  await expect.element(saveButton).toBeDisabled()
  expect(reportError).toHaveBeenCalledExactlyOnceWith(readError)
})

test("opens with the address of the open YouTrack before one is stored", async () => {
  await SettingsStore.save(EMPTY_SETTINGS)
  await browser.tabs.create({ url: OPEN_URL, active: true })

  root.render(<Popup />)

  await expect.element(baseURLInput).toHaveValue("https://open.youtrack.cloud")
  await expect
    .element(message)
    .toHaveTextContent("These settings are not saved yet.")
})

test("keeps the typed token beside the address of the open YouTrack", async () => {
  await SettingsStore.save(EMPTY_SETTINGS)
  await SettingsDraftStore.save(
    new SettingsDraft(EMPTY_SETTINGS).withSetting("youtrackToken", "typed")
  )
  await browser.tabs.create({ url: OPEN_URL, active: true })

  root.render(<Popup />)

  await expect.element(baseURLInput).toHaveValue("https://open.youtrack.cloud")
  await expect.element(tokenInput).toHaveValue("typed")
})

test("keeps the stored address when another YouTrack is open", async () => {
  await browser.tabs.create({ url: OPEN_URL, active: true })

  root.render(<Popup />)

  await expect.element(baseURLInput).toHaveValue(STORED_SETTINGS.baseURL)
})

test("keeps the typed address when another YouTrack is open", async () => {
  await SettingsStore.save(EMPTY_SETTINGS)
  await SettingsDraftStore.save(
    new SettingsDraft(EMPTY_SETTINGS).withSetting("baseURL", "https://typed")
  )
  await browser.tabs.create({ url: OPEN_URL, active: true })

  root.render(<Popup />)

  await expect.element(baseURLInput).toHaveValue("https://typed")
})

test("keeps a stored address cleared when a YouTrack is open", async () => {
  await SettingsDraftStore.save(
    new SettingsDraft(STORED_SETTINGS).withSetting("baseURL", "")
  )
  await browser.tabs.create({ url: OPEN_URL, active: true })

  root.render(<Popup />)

  await expect
    .element(message)
    .toHaveTextContent("These settings are not saved yet.")
  await expect.element(baseURLInput).toHaveValue("")
})

test("opens without an address when the open tab cannot be read, and reports why", async () => {
  await SettingsStore.save(EMPTY_SETTINGS)
  const queryError = new Error("The tabs cannot be queried.")
  vi.spyOn(browser.tabs, "query").mockRejectedValueOnce(queryError)
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()

  root.render(<Popup />)

  await expect.element(saveButton).toBeEnabled()
  await expect.element(baseURLInput).toHaveValue("")
  expect(reportError).toHaveBeenCalledExactlyOnceWith(queryError)
})
