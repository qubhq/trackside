import { createRoot, type Root } from "react-dom/client"
import { unload } from "swr"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { type Locator, page, userEvent } from "vitest/browser"
import { browser } from "wxt/browser"

import { PopupPages } from "~/entrypoints/popup/popup_pages"
import { SettingsDraft } from "~/entrypoints/popup/settings_draft"
import { FEATURE_GROUPS } from "~/utils/features/feature_groups"
import { FeatureSwitches } from "~/utils/features/feature_switches"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { SettingsStore } from "~/utils/settings/settings_store"

import { FakeYoutrack } from "../../support/fake_youtrack"

const STORED_SETTINGS = {
  baseURL: "https://first.youtrack.cloud",
  youtrackToken: "first-token"
}

const SAVE_FAILED = "This could not be saved. Try again."

const featuresButton = page.getByRole("button", { name: "Features" })
const settingsButton = page.getByRole("button", { name: "Settings" })
const connection = page.getByRole("status", { name: "Connection" })
const tokenInput = page.getByLabelText("Permanent token")
const swimlanes = page.getByRole("group", { name: "Board swimlanes" })
const linkedIssues = page.getByRole("group", { name: "Linked issues" })
const swimlaneState = swimlanes.getByRole("switch", { name: "State" })
const swimlanePriority = swimlanes.getByRole("switch", { name: "Priority" })
const linkedIssueState = linkedIssues.getByRole("switch", { name: "State" })

let root: Root

beforeEach(async () => {
  const youtrack = new FakeYoutrack(STORED_SETTINGS.baseURL, {})
  youtrack.addUser(STORED_SETTINGS.youtrackToken, {
    fullName: "First user",
    avatarUrl: "/avatar/1"
  })
  vi.stubGlobal("fetch", youtrack.fetch)
  await SettingsStore.save(STORED_SETTINGS)
})

afterEach(() => {
  root.unmount()
  document.body.replaceChildren()
  unload({ revalidate: false })
})

test.each(Object.values(FEATURE_GROUPS))(
  "shows a switch for each feature of the group $name, in its order",
  async ({ name, features }) => {
    openPages()

    const group = page.getByRole("group", { name })
    await expect.element(group).toBeVisible()
    const labels = group
      .getByRole("switch")
      .elements()
      .map((element) => element.getAttribute("aria-label"))
    expect(labels).toEqual(features.map((feature) => feature.name))
  }
)

test("describes a switch whose name does not say enough", async () => {
  openPages()

  await expect
    .element(swimlanes.getByRole("switch", { name: "Blocked" }))
    .toHaveAccessibleDescription("Depends on an issue that is not resolved")
})

test("shows which features are on", async () => {
  openPages(new FeatureSwitches(["swimlane_state"]))

  await expect.element(swimlaneState).not.toBeChecked()
  await expect.element(swimlanePriority).toBeChecked()
  await expect.element(linkedIssueState).toBeChecked()
})

test("stores that a feature is turned off", async () => {
  openPages()

  await turn(swimlaneState)

  await expect.element(swimlaneState).not.toBeChecked()
  await expect.element(linkedIssueState).toBeChecked()
  expect(await FeatureSwitchesStore.read()).toEqual(
    new FeatureSwitches(["swimlane_state"])
  )
})

test("stores that a feature is turned on", async () => {
  await FeatureSwitchesStore.save("swimlane_state", false)
  openPages(new FeatureSwitches(["swimlane_state"]))

  await turn(swimlaneState)

  await expect.element(swimlaneState).toBeChecked()
  await vi.waitFor(async () =>
    expect(await FeatureSwitchesStore.read()).toEqual(new FeatureSwitches())
  )
})

test.each(
  Object.values(FEATURE_GROUPS).flatMap((group) =>
    group.features.map(({ id, name }) => ({ id, group: group.name, name }))
  )
)(
  "turns the feature $id off when its switch is clicked",
  async ({ id, group, name }) => {
    openPages()

    await turn(
      page.getByRole("group", { name: group }).getByRole("switch", { name })
    )

    await vi.waitFor(async () =>
      expect(await FeatureSwitchesStore.read()).toEqual(
        new FeatureSwitches([id])
      )
    )
  }
)

test.each([
  ["name", "State", "State"],
  ["description", "Blocked", "Depends on an issue that is not resolved"]
])("turns a feature off when its %s is clicked", async (_, name, text) => {
  openPages()

  await swimlanes.getByText(text, { exact: true }).click()

  await expect
    .element(swimlanes.getByRole("switch", { name }))
    .not.toBeChecked()
})

test("turns a feature with the keyboard", async () => {
  openPages()
  await userEvent.tab()
  await userEvent.tab()
  await userEvent.tab()

  await userEvent.keyboard(" ")

  await expect.element(swimlanePriority).toHaveFocus()
  await expect.element(swimlanePriority).not.toBeChecked()
})

test("shows a feature as turned while its switch is being stored", async () => {
  const { promise: pendingSave, resolve: finishSave } =
    Promise.withResolvers<void>()
  const save = FeatureSwitchesStore.save.bind(FeatureSwitchesStore)
  vi.spyOn(FeatureSwitchesStore, "save").mockImplementationOnce(
    async (id, isOn) => {
      await pendingSave
      await save(id, isOn)
    }
  )
  openPages()

  await turn(swimlaneState)

  await expect.element(swimlaneState).not.toBeChecked()
  expect(await FeatureSwitchesStore.read()).toEqual(new FeatureSwitches())
  finishSave()
  await vi.waitFor(async () =>
    expect(await FeatureSwitchesStore.read()).toEqual(
      new FeatureSwitches(["swimlane_state"])
    )
  )
  await expect.element(swimlaneState).not.toBeChecked()
})

test("stores every feature that is turned before the first one is stored", async () => {
  openPages()

  await Promise.all([
    turn(swimlaneState),
    turn(swimlanePriority),
    turn(linkedIssueState)
  ])

  await vi.waitFor(async () =>
    expect(await FeatureSwitchesStore.read()).toEqual(
      new FeatureSwitches([
        "swimlane_priority",
        "swimlane_state",
        "linked_issue_state"
      ])
    )
  )
  await expect.element(swimlaneState).not.toBeChecked()
  await expect.element(swimlanePriority).not.toBeChecked()
  await expect.element(linkedIssueState).not.toBeChecked()
})

test("shows a feature as it is stored, and reports why, when its switch cannot be stored", async () => {
  const quotaError = new Error("This request exceeds the quota.")
  vi.spyOn(browser.storage.sync, "set").mockRejectedValueOnce(quotaError)
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  openPages()

  await turn(swimlaneState)

  await expect.element(swimlaneState).toHaveAccessibleDescription(SAVE_FAILED)
  await expect.element(swimlaneState).toBeChecked()
  expect(reportError).toHaveBeenCalledExactlyOnceWith(quotaError)
})

test("stores another feature when the switch of one cannot be stored", async () => {
  vi.spyOn(browser.storage.sync, "set").mockRejectedValueOnce(new Error())
  vi.spyOn(globalThis, "reportError").mockReturnValue()
  openPages()
  await turn(swimlaneState)
  await expect.element(swimlaneState).toHaveAccessibleDescription(SAVE_FAILED)

  await turn(swimlanePriority)

  await expect.element(swimlanePriority).not.toBeChecked()
  await expect
    .element(swimlanePriority)
    .not.toHaveAccessibleDescription(SAVE_FAILED)
  await expect.element(swimlaneState).toHaveAccessibleDescription(SAVE_FAILED)
  expect(await FeatureSwitchesStore.read()).toEqual(
    new FeatureSwitches(["swimlane_priority"])
  )
})

test("stores a switch that could not be stored before", async () => {
  vi.spyOn(browser.storage.sync, "set").mockRejectedValueOnce(new Error())
  vi.spyOn(globalThis, "reportError").mockReturnValue()
  openPages()
  await turn(swimlaneState)
  await expect.element(swimlaneState).toHaveAccessibleDescription(SAVE_FAILED)

  await turn(swimlaneState)

  await expect.element(swimlaneState).not.toBeChecked()
  await expect
    .element(swimlaneState)
    .not.toHaveAccessibleDescription(SAVE_FAILED)
})

test("shows a feature as it was turned after another page was open", async () => {
  openPages()
  await turn(swimlaneState)
  await settingsButton.click()

  await featuresButton.click()

  await expect.element(swimlaneState).not.toBeChecked()
})

test("keeps the typed settings while another page is open", async () => {
  openPages()
  await settingsButton.click()
  await userEvent.fill(tokenInput, "typed")
  await featuresButton.click()

  await settingsButton.click()

  await expect.element(tokenInput).toHaveValue("typed")
})

test("shows the connection of the stored settings beside the features", async () => {
  openPages()

  await expect.element(swimlaneState).toBeVisible()
  await expect.element(connection).toHaveTextContent("Connected as First user.")
})

test("shows beside the features that the settings have changes to save", async () => {
  openPages()
  await settingsButton.click()
  await userEvent.fill(tokenInput, "typed")

  await featuresButton.click()

  await expect
    .element(connection)
    .toHaveTextContent("Save the settings to check the connection.")
})

function openPages(storedFeatureSwitches = new FeatureSwitches()) {
  const container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
  root.render(
    <PopupPages
      storedDraft={new SettingsDraft(STORED_SETTINGS)}
      storedFeatureSwitches={storedFeatureSwitches}
    />
  )
}

async function turn(featureSwitch: Locator) {
  await featureSwitch.click({ force: true })
}
