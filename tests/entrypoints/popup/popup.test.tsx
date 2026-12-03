import { createRoot, type Root } from "react-dom/client"
import { unload } from "swr"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { page } from "vitest/browser"
import { browser, type Browser } from "wxt/browser"

import { Popup } from "~/entrypoints/popup/popup"
import { YoutrackDraft } from "~/entrypoints/popup/youtrack_draft"
import { YoutrackDraftStore } from "~/entrypoints/popup/youtrack_draft_store"
import { FeatureSwitches } from "~/utils/features/feature_switches"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { PageFailureStore } from "~/utils/page_failures/page_failure_store"
import { SavedYoutracks } from "~/utils/settings/saved_youtracks"
import { SettingsStore } from "~/utils/settings/settings_store"

import { FakeYoutrack } from "../../support/fake_youtrack"

const FIRST_ORIGIN = "https://first.youtrack.cloud"
const OPEN_ORIGIN = "https://open.youtrack.cloud"
const OPEN_URL = `${OPEN_ORIGIN}/youtrack/agiles/1-2/current`

const SAVED_YOUTRACKS = new SavedYoutracks([
  { origin: FIRST_ORIGIN, youtrackToken: "first-token" }
])

const MANIFEST: Browser.runtime.ManifestV3 = {
  manifest_version: 3,
  name: "First name",
  version: "1"
}

const baseURLInput = page.getByLabelText("YouTrack address")
const tokenInput = page.getByLabelText("Permanent token")
const issuesButton = page.getByRole("button", { name: "Issues" })
const swimlaneState = page.getByRole("switch", {
  name: "State, Board swimlanes"
})
const linkedIssueState = page.getByRole("switch", {
  name: "State, Linked issues"
})
const connection = page.getByRole("status", { name: "Connection" })

let root: Root
let youtrack: FakeYoutrack

beforeEach(async () => {
  youtrack = new FakeYoutrack(FIRST_ORIGIN, {})
  youtrack.addUser("first-token", {
    fullName: "First user",
    avatarUrl: "/avatar/1"
  })
  vi.stubGlobal("fetch", youtrack.fetch)
  await browser.windows.create({ focused: true })
  vi.spyOn(browser.runtime, "getManifest").mockReturnValue(MANIFEST)
  await SettingsStore.save(SAVED_YOUTRACKS)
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
  const { promise: youtracks, resolve: finishRead } =
    Promise.withResolvers<SavedYoutracks>()
  vi.spyOn(SettingsStore, "read").mockReturnValueOnce(youtracks)

  root.render(<Popup />)

  await expect.element(page.getByText("Reading the settings…")).toBeVisible()
  await expect.element(issuesButton).not.toBeInTheDocument()
  finishRead(SAVED_YOUTRACKS)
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

test.each([
  ["a YouTrack is saved", SAVED_YOUTRACKS],
  ["no YouTrack is saved", new SavedYoutracks()]
])("opens with the issues when %s", async (_, youtracks) => {
  await SettingsStore.save(youtracks)

  root.render(<Popup />)

  await expect.element(issuesButton).toHaveAttribute("aria-pressed", "true")
  await expect.element(swimlaneState).toBeVisible()
  await expect.element(connection).toBeEmptyDOMElement()
})

test("opens with the feature switches that are stored", async () => {
  await FeatureSwitchesStore.save("swimlane_state", false)

  root.render(<Popup />)

  await expect.element(swimlaneState).not.toBeChecked()
  await expect.element(linkedIssueState).toBeChecked()
})

test("opens with the settings, and what was typed, while a YouTrack was being added", async () => {
  await YoutrackDraftStore.save(
    YoutrackDraft.ofNewYoutrack("https://second.youtrack.cloud")
  )

  root.render(<Popup />)

  await expect
    .element(baseURLInput)
    .toHaveValue("https://second.youtrack.cloud")
  await expect.element(tokenInput).toHaveValue("")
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

test("explains that YouTrack rejected the token of a saved YouTrack", async () => {
  youtrack.deleteUser("first-token")

  root.render(<Popup />)

  await expect
    .element(connection)
    .toHaveTextContent(
      "YouTrack rejected the token of first.youtrack.cloudCreate a new one, and change it in Settings."
    )
})

test("explains that there is no YouTrack at a saved address", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 404 }))

  root.render(<Popup />)

  await expect
    .element(connection)
    .toHaveTextContent(
      "There is no YouTrack at first.youtrack.cloudCheck its address, and add it again in Settings."
    )
})

test("opens the settings from the explanation of a rejected token", async () => {
  youtrack.deleteUser("first-token")
  root.render(<Popup />)

  await connection.getByRole("button", { name: "Settings" }).click()

  await expect
    .element(
      page
        .getByRole("article", { name: "first.youtrack.cloud" })
        .getByText("YouTrack rejected this token.")
    )
    .toBeVisible()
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

test("explains the failure of the page in the open tab before a rejected token", async () => {
  youtrack.deleteUser("first-token")
  const { id } = await browser.tabs.create({ url: OPEN_URL, active: true })
  await PageFailureStore.save(id!, {
    origin: OPEN_ORIGIN,
    failure: "request_failed"
  })

  root.render(<Popup />)

  await expect
    .element(connection)
    .toHaveTextContent(
      "The facts of this page could not be requestedYouTrack answered with an error. If it stays, report a problem."
    )
})

test("adds the open YouTrack from the explanation of a failure", async () => {
  const { id } = await browser.tabs.create({ url: OPEN_URL, active: true })
  await PageFailureStore.save(id!, {
    origin: OPEN_ORIGIN,
    failure: "login_rejected"
  })
  root.render(<Popup />)

  await connection.getByRole("button", { name: "Settings" }).click()
  await page.getByRole("button", { name: "Add YouTrack" }).click()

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

  await expect.element(issuesButton).toBeVisible()
  await expect.element(connection).toBeEmptyDOMElement()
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

  await expect.element(connection).toBeEmptyDOMElement()
})
