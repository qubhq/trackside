import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { page, userEvent } from "vitest/browser"
import { browser } from "wxt/browser"
import { fakeBrowser } from "wxt/testing/fake-browser"

import { Popup } from "~/entrypoints/popup/popup"
import { SettingsDraft } from "~/entrypoints/popup/settings_draft"
import { SettingsDraftStore } from "~/entrypoints/popup/settings_draft_store"
import { SettingsStore } from "~/utils/settings/settings_store"

const EMPTY_SETTINGS = { baseURL: "", youtrackToken: "" }

const STORED_SETTINGS = {
  baseURL: "https://first.youtrack.cloud",
  youtrackToken: "first-token"
}

const CHANGED_SETTINGS = {
  baseURL: "https://second.youtrack.cloud",
  youtrackToken: "second-token"
}

const baseURLInput = page.getByLabelText("Youtrack base URL")
const tokenInput = page.getByLabelText("Insert your youtrack token")
const saveButton = page.getByRole("button", { name: "Save settings" })
const saveMessage = page.getByRole("status")
const tokenLink = page.getByRole("link", { name: "Get Your Token here" })

let root: Root

beforeEach(() => {
  fakeBrowser.reset()
})

afterEach(() => {
  root.unmount()
  document.body.replaceChildren()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test("shows the stored settings", async () => {
  openPopup(STORED_SETTINGS)

  await expect.element(baseURLInput).toHaveValue(STORED_SETTINGS.baseURL)
  await expect.element(tokenInput).toHaveValue(STORED_SETTINGS.youtrackToken)
  await expect.element(saveMessage).toBeEmptyDOMElement()
})

test("hides the token", async () => {
  openPopup(STORED_SETTINGS)

  await expect.element(tokenInput).toHaveAttribute("type", "password")
})

test("stores no setting while it is typed", async () => {
  const save = vi.spyOn(browser.storage.sync, "set")
  openPopup(EMPTY_SETTINGS)

  await typeSettings(CHANGED_SETTINGS)

  await expect
    .element(saveMessage)
    .toHaveTextContent("These settings are not saved yet.")
  expect(save).not.toHaveBeenCalled()
})

test("stores the typed settings when they are saved", async () => {
  openPopup(STORED_SETTINGS)
  await typeSettings(CHANGED_SETTINGS)

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  expect(await SettingsStore.read()).toEqual(CHANGED_SETTINGS)
  await expect.element(baseURLInput).toHaveValue(CHANGED_SETTINGS.baseURL)
  await expect.element(tokenInput).toHaveValue(CHANGED_SETTINGS.youtrackToken)
})

test("stores the typed settings on Enter", async () => {
  openPopup(EMPTY_SETTINGS)
  await typeSettings(CHANGED_SETTINGS)

  await userEvent.keyboard("{Enter}")

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  expect(await SettingsStore.read()).toEqual(CHANGED_SETTINGS)
})

test("stores cleared settings", async () => {
  await SettingsStore.save(STORED_SETTINGS)
  openPopup(STORED_SETTINGS)
  await typeSettings(EMPTY_SETTINGS)

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  expect(await SettingsStore.read()).toEqual(EMPTY_SETTINGS)
})

test.each([
  "second.youtrack.cloud",
  "http://second.youtrack.cloud",
  "https://second.youtrack.cloud:99999"
])("does not store the base URL %s", async (baseURL) => {
  await SettingsStore.save(STORED_SETTINGS)
  openPopup(STORED_SETTINGS)
  await typeSettings({ ...CHANGED_SETTINGS, baseURL })

  await saveButton.click()

  await expect.element(baseURLInput).toBeInvalid()
  expect(baseURLInput.element()).toHaveProperty(
    "validationMessage",
    "Enter an address that starts with https://"
  )
  expect(await SettingsStore.read()).toEqual(STORED_SETTINGS)
})

test("leaves a setting that was not typed as it is stored", async () => {
  openPopup(STORED_SETTINGS)
  await SettingsStore.save({ youtrackToken: CHANGED_SETTINGS.youtrackToken })
  await userEvent.fill(baseURLInput, CHANGED_SETTINGS.baseURL)

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  expect(await SettingsStore.read()).toEqual(CHANGED_SETTINGS)
})

test("leaves a setting that was saved before as it is stored", async () => {
  openPopup(EMPTY_SETTINGS)
  await userEvent.fill(tokenInput, STORED_SETTINGS.youtrackToken)
  await saveButton.click()
  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  await SettingsStore.save({ youtrackToken: CHANGED_SETTINGS.youtrackToken })
  await userEvent.fill(baseURLInput, CHANGED_SETTINGS.baseURL)

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  expect(await SettingsStore.read()).toEqual(CHANGED_SETTINGS)
})

test("shows a drafted setting beside a stored setting", async () => {
  openPopup(STORED_SETTINGS, { baseURL: CHANGED_SETTINGS.baseURL })

  await expect.element(baseURLInput).toHaveValue(CHANGED_SETTINGS.baseURL)
  await expect.element(tokenInput).toHaveValue(STORED_SETTINGS.youtrackToken)
})

test("cannot change the settings while they are being stored", async () => {
  const { promise: stored, resolve: finishSave } = Promise.withResolvers<void>()
  vi.spyOn(SettingsStore, "save").mockReturnValueOnce(stored)
  openPopup(STORED_SETTINGS)
  await typeSettings(CHANGED_SETTINGS)

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Saving…")
  await expect.element(saveButton).toBeDisabled()
  await expect.element(baseURLInput).toHaveAttribute("readonly")
  await expect.element(tokenInput).toHaveAttribute("readonly")
  finishSave()
  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
})

test.each([
  "HTTPS://second.youtrack.cloud",
  "https://second.youtrack.cloud/youtrack/agiles/1-2/current"
])("stores the base URL %s", async (baseURL) => {
  openPopup(EMPTY_SETTINGS)
  await typeSettings({ ...CHANGED_SETTINGS, baseURL })

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  expect(await SettingsStore.read()).toEqual({ ...CHANGED_SETTINGS, baseURL })
})

test("stores a base URL that was corrected", async () => {
  openPopup(EMPTY_SETTINGS)
  await userEvent.fill(baseURLInput, "second.youtrack.cloud")
  await userEvent.fill(baseURLInput, CHANGED_SETTINGS.baseURL)

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
})

test("says that settings are not saved after they change again", async () => {
  openPopup(EMPTY_SETTINGS)
  await typeSettings(STORED_SETTINGS)
  await saveButton.click()
  await expect.element(saveMessage).toHaveTextContent("Settings saved.")

  await typeSettings(CHANGED_SETTINGS)

  await expect
    .element(saveMessage)
    .toHaveTextContent("These settings are not saved yet.")
})

test.each(["baseURL", "youtrackToken"] as const)(
  "says that settings are not saved when only the %s setting changes",
  async (name) => {
    openPopup(STORED_SETTINGS)

    await typeSettings({ ...STORED_SETTINGS, [name]: CHANGED_SETTINGS[name] })

    await expect
      .element(saveMessage)
      .toHaveTextContent("These settings are not saved yet.")
  }
)

test("keeps the typed settings, and reports why, when they cannot be stored", async () => {
  const quotaError = new Error("This request exceeds the quota.")
  vi.spyOn(browser.storage.sync, "set").mockRejectedValueOnce(quotaError)
  const reportError = vi.fn()
  vi.stubGlobal("reportError", reportError)
  openPopup(STORED_SETTINGS)
  await typeSettings(CHANGED_SETTINGS)

  await saveButton.click()

  await expect
    .element(saveMessage)
    .toHaveTextContent("The settings could not be saved. Try again.")
  await expect.element(baseURLInput).toHaveValue(CHANGED_SETTINGS.baseURL)
  expect(await SettingsDraftStore.read(STORED_SETTINGS)).toEqual(
    new SettingsDraft(STORED_SETTINGS, CHANGED_SETTINGS)
  )
  expect(reportError).toHaveBeenCalledExactlyOnceWith(quotaError)
})

test("shows that settings are not saved when they change after they could not be stored", async () => {
  vi.spyOn(browser.storage.sync, "set").mockRejectedValueOnce(new Error())
  vi.stubGlobal("reportError", vi.fn())
  openPopup(STORED_SETTINGS)
  await userEvent.fill(tokenInput, "rejected-token")
  await saveButton.click()
  await expect
    .element(saveMessage)
    .toHaveTextContent("The settings could not be saved. Try again.")

  await userEvent.fill(tokenInput, CHANGED_SETTINGS.youtrackToken)

  await expect
    .element(saveMessage)
    .toHaveTextContent("These settings are not saved yet.")
})

test("shows that the settings are saved, and reports why, when their draft cannot be cleared", async () => {
  const clearError = new Error("The session storage is not available.")
  vi.spyOn(browser.storage.session, "remove").mockRejectedValueOnce(clearError)
  const reportError = vi.fn()
  vi.stubGlobal("reportError", reportError)
  openPopup(STORED_SETTINGS)
  await typeSettings(CHANGED_SETTINGS)

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  expect(await SettingsStore.read()).toEqual(CHANGED_SETTINGS)
  expect(reportError).toHaveBeenCalledExactlyOnceWith(clearError)
})

test("stores settings that could not be stored before", async () => {
  vi.spyOn(browser.storage.sync, "set").mockRejectedValueOnce(new Error())
  vi.stubGlobal("reportError", vi.fn())
  openPopup(STORED_SETTINGS)
  await typeSettings(CHANGED_SETTINGS)
  await saveButton.click()
  await expect
    .element(saveMessage)
    .toHaveTextContent("The settings could not be saved. Try again.")

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  expect(await SettingsStore.read()).toEqual(CHANGED_SETTINGS)
})

test("drafts the settings as they are typed", async () => {
  openPopup(STORED_SETTINGS)

  await typeSettings(CHANGED_SETTINGS)

  await vi.waitFor(async () =>
    expect(await SettingsDraftStore.read(STORED_SETTINGS)).toEqual(
      new SettingsDraft(STORED_SETTINGS, CHANGED_SETTINGS)
    )
  )
})

test("shows the drafted settings instead of the stored settings", async () => {
  openPopup(STORED_SETTINGS, CHANGED_SETTINGS)

  await expect.element(baseURLInput).toHaveValue(CHANGED_SETTINGS.baseURL)
  await expect.element(tokenInput).toHaveValue(CHANGED_SETTINGS.youtrackToken)
  await expect
    .element(saveMessage)
    .toHaveTextContent("These settings are not saved yet.")
})

test("has no draft after the settings are saved", async () => {
  openPopup(STORED_SETTINGS)
  await typeSettings(CHANGED_SETTINGS)

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  expect(await browser.storage.session.get()).toEqual({})
})

test("reports a draft that cannot be stored", async () => {
  const quotaError = new Error("This request exceeds the quota.")
  vi.spyOn(browser.storage.session, "set").mockRejectedValueOnce(quotaError)
  const reportError = vi.fn()
  vi.stubGlobal("reportError", reportError)
  openPopup(EMPTY_SETTINGS)

  await userEvent.type(tokenInput, "t")

  await vi.waitFor(() =>
    expect(reportError).toHaveBeenCalledExactlyOnceWith(quotaError)
  )
})

test("links to the page with the tokens of the typed base URL", async () => {
  openPopup(STORED_SETTINGS)

  await typeSettings(CHANGED_SETTINGS)

  await expect
    .element(tokenLink)
    .toHaveAttribute(
      "href",
      "https://second.youtrack.cloud/youtrack/users/me?tab=account-security"
    )
})

test("opens the page with the tokens in a tab of its own", async () => {
  openPopup(STORED_SETTINGS)

  await expect.element(tokenLink).toHaveAttribute("target", "_blank")
})

test("has no link without a base URL", async () => {
  openPopup({ ...STORED_SETTINGS, baseURL: "http://first.youtrack.cloud" })

  await expect.element(baseURLInput).toHaveValue("http://first.youtrack.cloud")
  await expect.element(tokenLink).not.toBeInTheDocument()
})

type PopupSettings = typeof EMPTY_SETTINGS

function openPopup(
  storedSettings: PopupSettings,
  typedSettings: Partial<PopupSettings> = {}
) {
  const container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
  root.render(
    <Popup
      storedDraft={
        new SettingsDraft(storedSettings, {
          ...storedSettings,
          ...typedSettings
        })
      }
    />
  )
}

async function typeSettings({ baseURL, youtrackToken }: PopupSettings) {
  await userEvent.clear(baseURLInput)
  if (baseURL) await userEvent.type(baseURLInput, baseURL)
  await userEvent.clear(tokenInput)
  if (youtrackToken) await userEvent.type(tokenInput, youtrackToken)
}
