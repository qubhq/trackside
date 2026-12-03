import { createRoot, type Root } from "react-dom/client"
import { unload } from "swr"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { page, userEvent } from "vitest/browser"
import { browser } from "wxt/browser"

import { PopupPages } from "~/entrypoints/popup/popup_pages"
import { SettingsDraft } from "~/entrypoints/popup/settings_draft"
import { SettingsDraftStore } from "~/entrypoints/popup/settings_draft_store"
import { FeatureSwitches } from "~/utils/features/feature_switches"
import { SettingsStore } from "~/utils/settings/settings_store"
import type { Settings } from "~/utils/settings/types"

import { FakeYoutrack } from "../../support/fake_youtrack"

const EMPTY_SETTINGS = { baseURL: "", youtrackToken: "" }

const STORED_SETTINGS = {
  baseURL: "https://first.youtrack.cloud",
  youtrackToken: "first-token"
}

const CHANGED_SETTINGS = {
  baseURL: "https://second.youtrack.cloud",
  youtrackToken: "second-token"
}

const FIRST_USER = { fullName: "First user", avatarUrl: "/avatar/1" }
const SECOND_USER = { fullName: "Second user", avatarUrl: "/avatar/2" }

const MANIFEST = {
  manifest_version: 3,
  name: "First name",
  version: "1.2.3"
} as const

const baseURLInput = page.getByLabelText("YouTrack address")
const tokenInput = page.getByLabelText("Permanent token")
const saveButton = page.getByRole("button", { name: "Save" })
const saveMessage = page.getByRole("status", { name: "Settings" })
const connection = page.getByRole("status", { name: "Connection" })
const tokenLink = page.getByRole("link", { name: "Account Security" })

let firstYoutrack: FakeYoutrack
let secondYoutrack: FakeYoutrack
let root: Root

beforeEach(() => {
  firstYoutrack = new FakeYoutrack(STORED_SETTINGS.baseURL, {})
  firstYoutrack.addUser(STORED_SETTINGS.youtrackToken, FIRST_USER)
  secondYoutrack = new FakeYoutrack(CHANGED_SETTINGS.baseURL, {})
  secondYoutrack.addUser(CHANGED_SETTINGS.youtrackToken, SECOND_USER)

  vi.stubGlobal("fetch", (input: URL, init: RequestInit) =>
    input.origin === STORED_SETTINGS.baseURL
      ? firstYoutrack.fetch(input, init)
      : secondYoutrack.fetch(input, init)
  )
  vi.spyOn(browser.runtime, "getManifest").mockReturnValue(MANIFEST)
})

afterEach(() => {
  root.unmount()
  document.body.replaceChildren()
  unload({ revalidate: false })
})

test("shows the stored settings", async () => {
  await openForm(STORED_SETTINGS)

  await expect.element(baseURLInput).toHaveValue(STORED_SETTINGS.baseURL)
  await expect.element(tokenInput).toHaveValue(STORED_SETTINGS.youtrackToken)
  await expect.element(saveMessage).toBeEmptyDOMElement()
})

test("hides the token", async () => {
  await openForm(STORED_SETTINGS)

  await expect.element(tokenInput).toHaveAttribute("type", "password")
})

test("stores no setting while it is typed", async () => {
  await openForm(EMPTY_SETTINGS)
  const save = vi.spyOn(browser.storage.local, "set")

  await typeSettings(CHANGED_SETTINGS)

  await expect
    .element(saveMessage)
    .toHaveTextContent("These settings are not saved yet.")
  expect(save).not.toHaveBeenCalled()
})

test("stores the typed settings when they are saved", async () => {
  await openForm(STORED_SETTINGS)
  await typeSettings(CHANGED_SETTINGS)

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  expect(await SettingsStore.read()).toEqual(CHANGED_SETTINGS)
  await expect.element(baseURLInput).toHaveValue(CHANGED_SETTINGS.baseURL)
  await expect.element(tokenInput).toHaveValue(CHANGED_SETTINGS.youtrackToken)
})

test("stores the typed settings on Enter", async () => {
  await openForm(EMPTY_SETTINGS)
  await typeSettings(CHANGED_SETTINGS)

  await userEvent.keyboard("{Enter}")

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  expect(await SettingsStore.read()).toEqual(CHANGED_SETTINGS)
})

test("stores cleared settings", async () => {
  await SettingsStore.save(STORED_SETTINGS)
  await openForm(STORED_SETTINGS)
  await typeSettings(EMPTY_SETTINGS)

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  expect(await SettingsStore.read()).toEqual(EMPTY_SETTINGS)
})

test.each([
  "second.youtrack.cloud",
  "http://second.youtrack.cloud",
  "https://second.youtrack.cloud:99999",
  "https://second.example.com"
])("does not store the base URL %s", async (baseURL) => {
  await SettingsStore.save(STORED_SETTINGS)
  await openForm(STORED_SETTINGS)
  await typeSettings({ ...CHANGED_SETTINGS, baseURL })

  await saveButton.click()

  await expect.element(baseURLInput).toHaveFocus()
  await expect
    .element(baseURLInput)
    .toHaveAccessibleDescription(
      "Enter an address like https://example.youtrack.cloud"
    )
  expect(await SettingsStore.read()).toEqual(STORED_SETTINGS)
})

test("leaves a setting that was not typed as it is stored", async () => {
  await openForm(STORED_SETTINGS)
  await SettingsStore.save({ youtrackToken: CHANGED_SETTINGS.youtrackToken })
  await userEvent.fill(baseURLInput, CHANGED_SETTINGS.baseURL)

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  expect(await SettingsStore.read()).toEqual(CHANGED_SETTINGS)
  await expect.element(tokenInput).toHaveValue(CHANGED_SETTINGS.youtrackToken)
  await expect
    .element(connection)
    .toHaveTextContent("Connected as Second user.")
})

test("leaves a setting that was saved before as it is stored", async () => {
  await openForm(EMPTY_SETTINGS)
  await userEvent.fill(tokenInput, STORED_SETTINGS.youtrackToken)
  await saveButton.click()
  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  await SettingsStore.save({ youtrackToken: CHANGED_SETTINGS.youtrackToken })
  await userEvent.fill(baseURLInput, CHANGED_SETTINGS.baseURL)

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  expect(await SettingsStore.read()).toEqual(CHANGED_SETTINGS)
  await expect.element(tokenInput).toHaveValue(CHANGED_SETTINGS.youtrackToken)
  await expect
    .element(connection)
    .toHaveTextContent("Connected as Second user.")
})

test("shows a drafted setting beside a stored setting", async () => {
  await openForm(STORED_SETTINGS, { baseURL: CHANGED_SETTINGS.baseURL })

  await expect.element(baseURLInput).toHaveValue(CHANGED_SETTINGS.baseURL)
  await expect.element(tokenInput).toHaveValue(STORED_SETTINGS.youtrackToken)
})

test("cannot change the settings while they are being stored", async () => {
  const { promise: stored, resolve: finishSave } = Promise.withResolvers<void>()
  await openForm(STORED_SETTINGS)
  vi.spyOn(SettingsStore, "save").mockReturnValueOnce(stored)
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
  await openForm(EMPTY_SETTINGS)
  await typeSettings({ ...CHANGED_SETTINGS, baseURL })

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  expect(await SettingsStore.read()).toEqual({ ...CHANGED_SETTINGS, baseURL })
})

test("stores a base URL that was corrected", async () => {
  await openForm(EMPTY_SETTINGS)
  await userEvent.fill(baseURLInput, "second.youtrack.cloud")
  await userEvent.fill(baseURLInput, CHANGED_SETTINGS.baseURL)

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
})

test("shows that settings are not saved after they change again", async () => {
  await openForm(EMPTY_SETTINGS)
  await typeSettings(STORED_SETTINGS)
  await saveButton.click()
  await expect.element(saveMessage).toHaveTextContent("Settings saved.")

  await typeSettings(CHANGED_SETTINGS)

  await expect
    .element(saveMessage)
    .toHaveTextContent("These settings are not saved yet.")
})

test.each(["baseURL", "youtrackToken"] as const)(
  "shows that settings are not saved when only the %s setting changes",
  async (name) => {
    await openForm(STORED_SETTINGS)

    await typeSettings({ ...STORED_SETTINGS, [name]: CHANGED_SETTINGS[name] })

    await expect
      .element(saveMessage)
      .toHaveTextContent("These settings are not saved yet.")
  }
)

test("keeps the typed settings, and reports why, when they cannot be stored", async () => {
  await openForm(STORED_SETTINGS)
  const quotaError = new Error("This request exceeds the quota.")
  vi.spyOn(browser.storage.local, "set").mockRejectedValueOnce(quotaError)
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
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
  await openForm(STORED_SETTINGS)
  vi.spyOn(browser.storage.local, "set").mockRejectedValueOnce(new Error())
  vi.spyOn(globalThis, "reportError").mockReturnValue()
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
  await openForm(STORED_SETTINGS)
  const clearError = new Error("The session storage is not available.")
  vi.spyOn(browser.storage.session, "remove").mockRejectedValueOnce(clearError)
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  await typeSettings(CHANGED_SETTINGS)

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  expect(await SettingsStore.read()).toEqual(CHANGED_SETTINGS)
  expect(reportError).toHaveBeenCalledExactlyOnceWith(clearError)
})

test("stores settings that could not be stored before", async () => {
  await openForm(STORED_SETTINGS)
  vi.spyOn(browser.storage.local, "set").mockRejectedValueOnce(new Error())
  vi.spyOn(globalThis, "reportError").mockReturnValue()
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
  await openForm(STORED_SETTINGS)

  await typeSettings(CHANGED_SETTINGS)

  await vi.waitFor(async () =>
    expect(await SettingsDraftStore.read(STORED_SETTINGS)).toEqual(
      new SettingsDraft(STORED_SETTINGS, CHANGED_SETTINGS)
    )
  )
})

test("shows the drafted settings instead of the stored settings", async () => {
  await openForm(STORED_SETTINGS, CHANGED_SETTINGS)

  await expect.element(baseURLInput).toHaveValue(CHANGED_SETTINGS.baseURL)
  await expect.element(tokenInput).toHaveValue(CHANGED_SETTINGS.youtrackToken)
  await expect
    .element(saveMessage)
    .toHaveTextContent("These settings are not saved yet.")
})

test("has no draft after the settings are saved", async () => {
  await openForm(STORED_SETTINGS)
  await typeSettings(CHANGED_SETTINGS)

  await saveButton.click()

  await expect.element(saveMessage).toHaveTextContent("Settings saved.")
  expect(await browser.storage.session.get()).toEqual({})
})

test("reports a draft that cannot be stored", async () => {
  await openForm(EMPTY_SETTINGS)
  const quotaError = new Error("This request exceeds the quota.")
  vi.spyOn(browser.storage.session, "set").mockRejectedValueOnce(quotaError)
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()

  await userEvent.type(tokenInput, "t")

  await vi.waitFor(() =>
    expect(reportError).toHaveBeenCalledExactlyOnceWith(quotaError)
  )
})

test("links to the page with the tokens of the typed base URL", async () => {
  await openForm(STORED_SETTINGS)

  await typeSettings(CHANGED_SETTINGS)

  await expect
    .element(tokenLink)
    .toHaveAttribute(
      "href",
      "https://second.youtrack.cloud/youtrack/users/me?tab=account-security"
    )
})

test("opens the page with the tokens in a tab of its own", async () => {
  await openForm(STORED_SETTINGS)

  await expect.element(tokenLink).toHaveAttribute("target", "_blank")
})

test("shows no error while a base URL is typed for the first time", async () => {
  await openForm(EMPTY_SETTINGS)

  await userEvent.type(baseURLInput, "http")

  await expect.element(baseURLInput).toHaveValue("http")
  await expect.element(baseURLInput).not.toHaveAccessibleDescription()
})

test("shows an error once the base URL that was typed is left", async () => {
  await openForm(EMPTY_SETTINGS)
  await userEvent.type(baseURLInput, "http")

  await userEvent.click(tokenInput)

  await expect
    .element(baseURLInput)
    .toHaveAccessibleDescription(
      "Enter an address like https://example.youtrack.cloud"
    )
})

test("shows an error once the base URL that was typed is entered", async () => {
  await openForm(EMPTY_SETTINGS)
  await userEvent.type(baseURLInput, "http")

  await userEvent.keyboard("{Enter}")

  await expect.element(baseURLInput).toHaveFocus()
  await expect
    .element(baseURLInput)
    .toHaveAccessibleDescription(
      "Enter an address like https://example.youtrack.cloud"
    )
})

test("shows no error for an empty base URL that is left", async () => {
  await openForm(EMPTY_SETTINGS)
  await userEvent.click(baseURLInput)

  await userEvent.click(tokenInput)

  await expect.element(tokenInput).toHaveFocus()
  await expect.element(baseURLInput).not.toHaveAccessibleDescription()
})

test("shows an error for a stored base URL that YouTrack cannot have", async () => {
  await openForm({ ...STORED_SETTINGS, baseURL: "http://first.youtrack.cloud" })

  await expect
    .element(baseURLInput)
    .toHaveAccessibleDescription(
      "Enter an address like https://example.youtrack.cloud"
    )
})

test("shows no error once the base URL is corrected", async () => {
  await openForm({ ...STORED_SETTINGS, baseURL: "http://first.youtrack.cloud" })

  await userEvent.fill(baseURLInput, STORED_SETTINGS.baseURL)

  await expect.element(baseURLInput).not.toHaveAccessibleDescription()
})

test("has no link without a base URL", async () => {
  await openForm({ ...STORED_SETTINGS, baseURL: "http://first.youtrack.cloud" })

  await expect.element(baseURLInput).toHaveValue("http://first.youtrack.cloud")
  await expect.element(tokenLink).not.toBeInTheDocument()
})

test("shows the connection of the stored settings", async () => {
  await openForm(STORED_SETTINGS)

  await expect.element(connection).toHaveTextContent("Connected as First user.")
})

test("shows no connection for settings that are not saved", async () => {
  await openForm(STORED_SETTINGS)
  await typeSettings(CHANGED_SETTINGS)

  await expect
    .element(connection)
    .toHaveTextContent("Save the settings to check the connection.")
})

test("shows the connection of the settings that were saved", async () => {
  await openForm(STORED_SETTINGS)
  await typeSettings(CHANGED_SETTINGS)

  await saveButton.click()

  await expect
    .element(connection)
    .toHaveTextContent("Connected as Second user.")
})

test("shows that the connection is pending while the settings are being stored", async () => {
  const { promise: stored, resolve: finishSave } = Promise.withResolvers<void>()
  const save = SettingsStore.save.bind(SettingsStore)
  await openForm(STORED_SETTINGS)
  vi.spyOn(SettingsStore, "save").mockImplementationOnce(async (settings) => {
    await stored
    await save(settings)
  })
  await typeSettings(CHANGED_SETTINGS)

  await saveButton.click()

  await expect.element(connection).toHaveTextContent("Connecting to YouTrack…")
  finishSave()
  await expect
    .element(connection)
    .toHaveTextContent("Connected as Second user.")
})

test("shows the connection again when the settings are changed back", async () => {
  await openForm(STORED_SETTINGS)
  await userEvent.type(tokenInput, "x")
  await expect
    .element(connection)
    .toHaveTextContent("Save the settings to check the connection.")

  await userEvent.type(tokenInput, "{Backspace}")

  await expect.element(connection).toHaveTextContent("Connected as First user.")
})

test("requests the connection again when the same settings are saved again", async () => {
  vi.spyOn(globalThis, "reportError").mockReturnValue()
  firstYoutrack.deleteUser(STORED_SETTINGS.youtrackToken)
  await openForm(STORED_SETTINGS)
  await expect
    .element(connection.getByText("YouTrack rejected this token"))
    .toBeVisible()
  firstYoutrack.addUser(STORED_SETTINGS.youtrackToken, FIRST_USER)

  await saveButton.click()

  await expect.element(connection).toHaveTextContent("Connected as First user.")
})

test("shows which settings are missing after they are cleared", async () => {
  await openForm(STORED_SETTINGS)
  await typeSettings(EMPTY_SETTINGS)

  await saveButton.click()

  await expect
    .element(connection)
    .toHaveTextContent(
      "Badges use your login in YouTrack. Enter an address and a token to search from the address bar."
    )
})

async function openForm(
  storedSettings: Settings,
  typedSettings: Partial<Settings> = {}
) {
  await SettingsStore.save(storedSettings)
  const container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
  root.render(
    <PopupPages
      storedDraft={
        new SettingsDraft(storedSettings, {
          ...storedSettings,
          ...typedSettings
        })
      }
      storedFeatureSwitches={new FeatureSwitches()}
      openYoutrackOrigin={null}
    />
  )
  await page.getByRole("button", { name: "Settings" }).click()
}

async function typeSettings({ baseURL, youtrackToken }: Settings) {
  await userEvent.clear(baseURLInput)
  if (baseURL) await userEvent.type(baseURLInput, baseURL)
  await userEvent.clear(tokenInput)
  if (youtrackToken) await userEvent.type(tokenInput, youtrackToken)
}
