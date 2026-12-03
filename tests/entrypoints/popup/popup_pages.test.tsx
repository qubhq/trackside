import { createRoot, type Root } from "react-dom/client"
import { unload } from "swr"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { type Locator, page, userEvent } from "vitest/browser"
import { browser } from "wxt/browser"

import { PopupPages } from "~/entrypoints/popup/popup_pages"
import { SettingsDraft } from "~/entrypoints/popup/settings_draft"
import { FACT_IDS, FACTS } from "~/utils/features/facts"
import { FEATURE_GROUPS, type FeatureId } from "~/utils/features/feature_groups"
import { FeatureSwitches } from "~/utils/features/feature_switches"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { SettingsStore } from "~/utils/settings/settings_store"

import { FakeYoutrack } from "../../support/fake_youtrack"

const STORED_SETTINGS = {
  baseURL: "https://first.youtrack.cloud",
  youtrackToken: "first-token"
}

const SAVE_FAILED = /^Not saved\. Try again\./

const MANIFEST = {
  manifest_version: 3,
  name: "First name",
  version: "1.2.3"
} as const

const issuesButton = page.getByRole("button", { name: "Issues" })
const behaviorButton = page.getByRole("button", { name: "Behavior" })
const settingsButton = page.getByRole("button", { name: "Settings" })
const connection = page.getByRole("status", { name: "Connection" })
const tokenInput = page.getByLabelText("Permanent token")
const swimlaneState = factSwitch("State", "Board swimlanes")
const swimlanePriority = factSwitch("Priority", "Board swimlanes")
const swimlaneBlocked = factSwitch("Blocked", "Board swimlanes")
const linkedIssueState = factSwitch("State", "Linked issues")
const reportLink = page.getByRole("link", { name: "Report a problem" })
const addressBarSearch = page.getByRole("switch", {
  name: "Address bar search"
})

const groups = Object.values(FEATURE_GROUPS)
const factFeatures = groups
  .filter(({ isOfFacts }) => isOfFacts)
  .flatMap(({ name: place, features }) =>
    features.map(({ id, name, factId }) => ({ id, name, factId, place }))
  )
const otherFeatures = groups
  .filter(({ isOfFacts }) => !isOfFacts)
  .flatMap(({ name: group, features }) =>
    features.map(({ id, name, description }) => ({
      id,
      name,
      description,
      group
    }))
  )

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
})

afterEach(() => {
  root.unmount()
  document.body.replaceChildren()
  unload({ revalidate: false })
})

test("shows a row for each fact, with its badge as it looks on a page", async () => {
  openPages()

  await expect.element(page.getByRole("table")).toBeVisible()
  const rows = page.getByRole("rowheader").elements()
  expect(rows.map((row) => row.ariaLabel)).toEqual(
    FACT_IDS.map((factId) => FACTS[factId].name)
  )
  expect(
    rows.map((row) => row.querySelector("[aria-hidden] .badge") !== null)
  ).toEqual(FACT_IDS.map(() => true))
})

test("shows a column for each place", async () => {
  openPages()

  await expect.element(page.getByRole("table")).toBeVisible()
  expect(
    page
      .getByRole("columnheader")
      .elements()
      .map(({ textContent }) => textContent)
  ).toEqual([
    "Show",
    ...groups.filter(({ isOfFacts }) => isOfFacts).map(({ name }) => name)
  ])
})

test("shows one switch for each fact of each place", async () => {
  openPages()

  await expect.element(page.getByRole("table")).toBeVisible()
  expect(page.getByRole("switch").elements()).toHaveLength(factFeatures.length)
})

test.each(factFeatures)(
  "shows the switch of $id in the row of its fact and the column of its place",
  async ({ name, place }) => {
    openPages()

    const element = factSwitch(name, place)
    await expect.element(element).toBeVisible()
    const cell = element.element().closest("td")
    const column = page
      .getByRole("columnheader")
      .elements()
      .findIndex(({ textContent }) => textContent === place)
    expect(cell?.cellIndex).toBe(column)
    expect(cell?.parentElement?.querySelector("th")?.ariaLabel).toBe(name)
  }
)

test("describes the switch of a fact whose name does not say enough", async () => {
  openPages()

  await expect
    .element(swimlaneBlocked)
    .toHaveAccessibleDescription("Depends on an issue that is not resolved")
})

test("shows the features that are no facts on a page of their own, with what they do", async () => {
  openPages()
  await behaviorButton.click()

  await expect.element(addressBarSearch).toBeVisible()
  expect(
    page
      .getByRole("switch")
      .elements()
      .map(({ ariaLabel }) => ariaLabel)
  ).toEqual(otherFeatures.map(({ name }) => name))
  for (const { description } of otherFeatures) {
    if (description) {
      expect(document.body.textContent).toContain(description)
    }
  }
})

test.each(otherFeatures)(
  "shows the switch of $id in its group",
  async ({ name, group }) => {
    openPages()
    await behaviorButton.click()

    await expect
      .element(
        page
          .getByRole("group", { name: group })
          .getByRole("switch", { name, exact: true })
      )
      .toBeVisible()
  }
)

test("shows which features are on", async () => {
  openPages(new FeatureSwitches({ swimlane_state: false }))

  await expect.element(swimlaneState).not.toBeChecked()
  await expect.element(swimlanePriority).toBeChecked()
  await expect.element(linkedIssueState).toBeChecked()
})

test("stores that a feature is turned off", async () => {
  openPages()

  await turn(swimlaneState)

  await expect.element(swimlaneState).not.toBeChecked()
  await expect.element(linkedIssueState).toBeChecked()
  expect(await storedOffFactFeatures()).toEqual(["swimlane_state"])
})

test("stores that a feature is turned on", async () => {
  await FeatureSwitchesStore.save("swimlane_state", false)
  openPages(new FeatureSwitches({ swimlane_state: false }))

  await turn(swimlaneState)

  await expect.element(swimlaneState).toBeChecked()
  await vi.waitFor(async () =>
    expect(await storedOffFactFeatures()).toEqual([])
  )
})

test.each(factFeatures)(
  "turns the feature $id off when its switch is clicked",
  async ({ id, name, place }) => {
    openPages()

    await turn(factSwitch(name, place))

    await vi.waitFor(async () => expect(await isStoredOn(id)).toBe(false))
  }
)

test.each(otherFeatures)(
  "turns the feature $id when its switch is clicked",
  async ({ id, name }) => {
    const wasOn = await isStoredOn(id)
    openPages(await FeatureSwitchesStore.read())
    await behaviorButton.click()

    await turn(page.getByRole("switch", { name, exact: true }))

    await vi.waitFor(async () => expect(await isStoredOn(id)).toBe(!wasOn))
  }
)

test("turns a feature off when its description is clicked", async () => {
  openPages()
  await behaviorButton.click()

  await page
    .getByText("Type yt and an issue or words in the address bar", {
      exact: true
    })
    .click()

  await expect.element(addressBarSearch).not.toBeChecked()
})

test("turns a feature with the keyboard", async () => {
  openPages()
  await userEvent.tab()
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
  expect(await storedOffFactFeatures()).toEqual([])
  finishSave()
  await vi.waitFor(async () =>
    expect(await storedOffFactFeatures()).toEqual(["swimlane_state"])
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
    expect(await storedOffFactFeatures()).toEqual([
      "swimlane_priority",
      "swimlane_state",
      "linked_issue_state"
    ])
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
  expect(await storedOffFactFeatures()).toEqual(["swimlane_priority"])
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

test("shows that a feature that is no fact cannot be stored", async () => {
  vi.spyOn(browser.storage.sync, "set").mockRejectedValueOnce(new Error())
  vi.spyOn(globalThis, "reportError").mockReturnValue()
  openPages()
  await behaviorButton.click()

  await turn(addressBarSearch)

  await expect
    .element(addressBarSearch)
    .toHaveAccessibleDescription("This could not be saved. Try again.")
  await expect.element(addressBarSearch).toBeChecked()
})

test("shows a feature as it was turned after another page was open", async () => {
  openPages()
  await turn(swimlaneState)
  await settingsButton.click()

  await issuesButton.click()

  await expect.element(swimlaneState).not.toBeChecked()
})

test("keeps the typed settings while another page is open", async () => {
  openPages()
  await settingsButton.click()
  await userEvent.fill(tokenInput, "typed")
  await issuesButton.click()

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

  await issuesButton.click()

  await expect
    .element(connection)
    .toHaveTextContent("Save the settings to check the connection.")
})

test("shows who made the extension below the settings only", async () => {
  openPages()
  await expect.element(swimlaneState).toBeVisible()
  await expect.element(reportLink).not.toBeInTheDocument()

  await settingsButton.click()

  await expect.element(reportLink).toBeVisible()
})

function openPages(storedFeatureSwitches = new FeatureSwitches()) {
  const container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
  root.render(
    <PopupPages
      storedDraft={new SettingsDraft(STORED_SETTINGS)}
      storedFeatureSwitches={storedFeatureSwitches}
      openYoutrackOrigin={null}
    />
  )
}

function factSwitch(name: string, place: string) {
  return page.getByRole("switch", { name: `${name}, ${place}`, exact: true })
}

async function storedOffFactFeatures() {
  const featureSwitches = await FeatureSwitchesStore.read()
  return factFeatures
    .map(({ id }) => id)
    .filter((id) => !featureSwitches.isOn(id))
}

async function isStoredOn(id: FeatureId) {
  return (await FeatureSwitchesStore.read()).isOn(id)
}

async function turn(featureSwitch: Locator) {
  await featureSwitch.click({ force: true })
}
