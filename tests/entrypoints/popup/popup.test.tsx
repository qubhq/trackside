import { createRoot, type Root } from "react-dom/client"
import { unload } from "swr"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { page } from "vitest/browser"
import { browser, type Browser } from "wxt/browser"

import { Popup } from "~/entrypoints/popup/popup"
import { SettingsDraft } from "~/entrypoints/popup/settings_draft"
import { SettingsDraftStore } from "~/entrypoints/popup/settings_draft_store"
import { FeatureSwitches } from "~/utils/features/feature_switches"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { PageFailureStore } from "~/utils/page_failures/page_failure_store"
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

const OPEN_ORIGIN = "https://open.youtrack.cloud"
const OPEN_URL = `${OPEN_ORIGIN}/youtrack/agiles/1-2/current`

const baseURLInput = page.getByLabelText("YouTrack address")
const tokenInput = page.getByLabelText("Permanent token")
const issuesButton = page.getByRole("button", { name: "Issues" })
const settingsButton = page.getByRole("button", { name: "Settings" })
const swimlaneState = page.getByRole("switch", {
  name: "State, Board swimlanes"
})
const linkedIssueState = page.getByRole("switch", {
  name: "State, Linked issues"
})
const saveButton = page.getByRole("button", { name: "Save" })
const message = page.getByRole("status", { name: "Settings" })
const connection = page.getByRole("status", { name: "Connection" })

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

test("shows no page until the settings are read", async () => {
  const { promise: settings, resolve: finishRead } =
    Promise.withResolvers<typeof STORED_SETTINGS>()
  vi.spyOn(SettingsStore, "read").mockReturnValueOnce(settings)

  root.render(<Popup />)

  await expect.element(page.getByText("Reading the settings…")).toBeVisible()
  await expect.element(issuesButton).not.toBeInTheDocument()
  finishRead(STORED_SETTINGS)
  await expect.element(issuesButton).toBeVisible()
  await expect
    .element(page.getByText("Reading the settings…"))
    .not.toBeInTheDocument()
})

test("shows no page until the feature switches are read", async () => {
  const { promise: featureSwitches, resolve: finishRead } =
    Promise.withResolvers<FeatureSwitches>()
  vi.spyOn(FeatureSwitchesStore, "read").mockReturnValueOnce(featureSwitches)

  root.render(<Popup />)

  await expect.element(page.getByText("Reading the settings…")).toBeVisible()
  await expect.element(issuesButton).not.toBeInTheDocument()
  finishRead(new FeatureSwitches({ swimlane_state: false }))
  await expect.element(swimlaneState).not.toBeChecked()
})

test("opens with the issues when the stored settings are complete", async () => {
  root.render(<Popup />)

  await expect.element(issuesButton).toHaveAttribute("aria-pressed", "true")
  await expect.element(swimlaneState).toBeVisible()
  await expect.element(baseURLInput).not.toBeInTheDocument()
})

test("opens with the feature switches that are stored", async () => {
  await FeatureSwitchesStore.save("swimlane_state", false)

  root.render(<Popup />)

  await expect.element(swimlaneState).not.toBeChecked()
  await expect.element(linkedIssueState).toBeChecked()
})

test.each([
  ["incomplete", { ...STORED_SETTINGS, youtrackToken: "" }],
  ["empty", EMPTY_SETTINGS]
])(
  "opens with the issues when the settings are %s",
  async (_, storedSettings) => {
    await SettingsStore.save(storedSettings)

    root.render(<Popup />)

    await expect.element(issuesButton).toHaveAttribute("aria-pressed", "true")
    await expect.element(swimlaneState).toBeVisible()
  }
)

test("opens with the settings when some were typed and not saved", async () => {
  await SettingsDraftStore.save(
    new SettingsDraft(STORED_SETTINGS).withSetting("youtrackToken", "typed")
  )

  root.render(<Popup />)

  await expect.element(tokenInput).toHaveValue("typed")
})

test("shows that the settings cannot be read, and reports why", async () => {
  const readError = new Error("The storage cannot be read.")
  vi.spyOn(browser.storage.local, "get").mockRejectedValueOnce(readError)
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()

  root.render(<Popup />)

  await expect
    .element(
      page.getByText("The settings could not be read. Open this popup again.")
    )
    .toBeVisible()
  await expect.element(issuesButton).not.toBeInTheDocument()
  expect(reportError).toHaveBeenCalledExactlyOnceWith(readError)
})

test("opens with the issues, and asks to save nothing, while a YouTrack is open and nothing is stored", async () => {
  await SettingsStore.save(EMPTY_SETTINGS)
  await browser.tabs.create({ url: OPEN_URL, active: true })

  root.render(<Popup />)

  await expect.element(issuesButton).toHaveAttribute("aria-pressed", "true")
  await expect
    .element(page.getByRole("status", { name: "Connection" }))
    .toHaveTextContent(
      "Badges use your login in YouTrack. Enter an address and a token to search from the address bar."
    )
})

test("opens the settings with the address of the open YouTrack before one is stored", async () => {
  await SettingsStore.save(EMPTY_SETTINGS)
  await browser.tabs.create({ url: OPEN_URL, active: true })

  root.render(<Popup />)
  await settingsButton.click()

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
  await settingsButton.click()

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
  await settingsButton.click()

  await expect.element(saveButton).toBeEnabled()
  await expect.element(baseURLInput).toHaveValue("")
  expect(reportError).toHaveBeenCalledExactlyOnceWith(queryError)
})

test.each([
  [
    "login_rejected",
    "YouTrack did not take your login on this page",
    "Log in to YouTrack again, or save a token for open.youtrack.cloud in Settings."
  ],
  [
    "token_rejected",
    "YouTrack rejected your login and the token",
    "Log in to YouTrack again, or replace the token in Settings."
  ],
  [
    "request_failed",
    "The facts of this page could not be requested",
    "YouTrack answered with an error. If it stays, report a problem."
  ]
] as const)(
  "explains the failure %s of the page in the open tab",
  async (failure, title, advice) => {
    const { id } = await browser.tabs.create({ url: OPEN_URL, active: true })
    await PageFailureStore.save(id!, { origin: OPEN_ORIGIN, failure })

    root.render(<Popup />)

    await expect.element(connection).toHaveTextContent(`${title}${advice}`)
  }
)

test("opens the settings, with the address of the open YouTrack, from the explanation of a failure", async () => {
  await SettingsStore.save(EMPTY_SETTINGS)
  const { id } = await browser.tabs.create({ url: OPEN_URL, active: true })
  await PageFailureStore.save(id!, {
    origin: OPEN_ORIGIN,
    failure: "login_rejected"
  })
  root.render(<Popup />)

  await connection.getByRole("button", { name: "Settings" }).click()

  await expect.element(baseURLInput).toHaveValue(OPEN_ORIGIN)
})

test("links the explanation of a failed request to a report of the problem", async () => {
  const { id } = await browser.tabs.create({ url: OPEN_URL, active: true })
  await PageFailureStore.save(id!, {
    origin: OPEN_ORIGIN,
    failure: "request_failed"
  })

  root.render(<Popup />)

  await expect
    .element(connection.getByRole("link", { name: "report a problem" }))
    .toHaveAttribute(
      "href",
      "https://github.com/qubhq/trackside/issues/new?template=bug_report.yml&trackside-version=1"
    )
})

test("explains no failure of another YouTrack that was open in the tab before", async () => {
  const { id } = await browser.tabs.create({ url: OPEN_URL, active: true })
  await PageFailureStore.save(id!, {
    origin: "https://other.youtrack.cloud",
    failure: "login_rejected"
  })

  root.render(<Popup />)

  await expect.element(connection).toHaveTextContent("Connected as First user.")
})

test("stops explaining a failure once the page in the open tab works again", async () => {
  const { id } = await browser.tabs.create({ url: OPEN_URL, active: true })
  await PageFailureStore.save(id!, {
    origin: OPEN_ORIGIN,
    failure: "login_rejected"
  })
  root.render(<Popup />)
  await expect
    .element(connection)
    .toHaveTextContent(
      "YouTrack did not take your login on this pageLog in to YouTrack again, or save a token for open.youtrack.cloud in Settings."
    )

  await PageFailureStore.save(id!, null)

  await expect.element(connection).toHaveTextContent("Connected as First user.")
})
