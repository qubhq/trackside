import { createRoot, type Root } from "react-dom/client"
import { unload } from "swr"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { page } from "vitest/browser"
import { browser, type Browser } from "wxt/browser"

import { Popup } from "~/entrypoints/popup/popup"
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
