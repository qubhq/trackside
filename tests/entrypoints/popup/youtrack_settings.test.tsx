import { createRoot, type Root } from "react-dom/client"
import { unload } from "swr"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { page, userEvent } from "vitest/browser"
import { browser } from "wxt/browser"

import { Popup } from "~/entrypoints/popup/popup"
import { YoutrackDraftStore } from "~/entrypoints/popup/youtrack_draft_store"
import { SavedYoutracks } from "~/utils/settings/saved_youtracks"
import { SettingsStore } from "~/utils/settings/settings_store"

import { FakeYoutrack } from "../../support/fake_youtrack"

const FIRST = {
  origin: "https://first.youtrack.cloud",
  youtrackToken: "first-token"
}
const SECOND = { origin: "https://second.youtrack.cloud", youtrackToken: "" }
const THIRD = {
  origin: "https://third.youtrack.cloud",
  youtrackToken: "third-token"
}
const OPEN_ORIGIN = "https://open.youtrack.cloud"

const settingsButton = page.getByRole("button", { name: "Settings" }).first()
const addButton = page.getByRole("button", { name: "Add YouTrack" })
const newYoutrack = page.getByRole("form", { name: "New YouTrack" })
const baseURLInput = page.getByLabelText("YouTrack address")
const tokenInput = page.getByLabelText("Permanent token")
const saveButton = page.getByRole("button", { name: "Save" })

let root: Root
let youtrack: FakeYoutrack

beforeEach(async () => {
  youtrack = new FakeYoutrack(FIRST.origin, {})
  youtrack.addUser("first-token", {
    fullName: "First user",
    avatarUrl: "/avatar/1"
  })
  vi.stubGlobal("fetch", rejectThird)
  await browser.windows.create({ focused: true })
  vi.spyOn(browser.runtime, "getManifest").mockReturnValue({
    manifest_version: 3,
    name: "First name",
    version: "1"
  })
  await SettingsStore.save(new SavedYoutracks([FIRST, SECOND, THIRD]))
  const container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  root.unmount()
  document.body.replaceChildren()
  unload({ revalidate: false })
})

test("shows every saved YouTrack in its order, with what its token does", async () => {
  await openSettings()

  await expect
    .element(card(FIRST))
    .toHaveTextContent(
      "first.youtrack.cloudConnected as First user.The address bar opens issues here, and suggests them.Change tokenRemove"
    )
  await expect
    .element(card(SECOND))
    .toHaveTextContent(
      "second.youtrack.cloudNo token.The address bar suggests its issues only with a token.Add tokenMake defaultRemove"
    )
  await expect
    .element(card(THIRD))
    .toHaveTextContent(
      "third.youtrack.cloudYouTrack rejected this token.The address bar suggests its issues.Change tokenMake defaultRemove"
    )
  expect(
    page
      .getByRole("article")
      .elements()
      .map(({ ariaLabel }) => ariaLabel)
  ).toEqual([
    "first.youtrack.cloud",
    "second.youtrack.cloud",
    "third.youtrack.cloud"
  ])
})

test("shows that a token is being checked", async () => {
  vi.stubGlobal("fetch", () => new Promise(() => undefined))

  await openSettings()

  await expect.element(card(FIRST).getByText("Connecting…")).toBeVisible()
})

test("adds a YouTrack, with a token, after the others", async () => {
  const fourth = new FakeYoutrack("https://fourth.youtrack.cloud", {})
  fourth.addUser("fourth-token", { fullName: "Fourth user", avatarUrl: "/a" })
  vi.stubGlobal("fetch", (input: URL, init: RequestInit) =>
    input.origin === "https://fourth.youtrack.cloud"
      ? fourth.fetch(input, init)
      : rejectThird(input, init)
  )
  await openSettings()

  await addButton.click()
  await baseURLInput.fill("https://fourth.youtrack.cloud")
  await tokenInput.fill("fourth-token")
  await saveButton.click()

  await expect.element(newYoutrack).not.toBeInTheDocument()
  await expect.element(addButton).toBeVisible()
  expect((await SettingsStore.read()).all).toEqual([
    FIRST,
    SECOND,
    THIRD,
    { origin: "https://fourth.youtrack.cloud", youtrackToken: "fourth-token" }
  ])
  await expect
    .element(
      card({ origin: "https://fourth.youtrack.cloud" }).getByText(
        "Connected as Fourth user."
      )
    )
    .toBeVisible()
})

test("adds a YouTrack without a token", async () => {
  await SettingsStore.save(new SavedYoutracks())
  await openSettings()

  await addButton.click()
  await baseURLInput.fill("https://fourth.youtrack.cloud")
  await userEvent.keyboard("{Enter}")

  await expect
    .element(
      card({ origin: "https://fourth.youtrack.cloud" }).getByText("No token.")
    )
    .toBeVisible()
  expect((await SettingsStore.read()).all).toEqual([
    { origin: "https://fourth.youtrack.cloud", youtrackToken: "" }
  ])
})

test("adds the YouTrack of an address that was pasted from one of its pages", async () => {
  await SettingsStore.save(new SavedYoutracks())
  await openSettings()

  await addButton.click()
  await baseURLInput.fill(
    "HTTPS://Fourth.youtrack.cloud/youtrack/agiles/1-2/current"
  )
  await saveButton.click()

  await expect.element(newYoutrack).not.toBeInTheDocument()
  expect((await SettingsStore.read()).all).toEqual([
    { origin: "https://fourth.youtrack.cloud", youtrackToken: "" }
  ])
})

test.each([
  "",
  "fourth.youtrack.cloud",
  "http://fourth.youtrack.cloud",
  "https://fourth.youtrack.cloud:99999",
  "https://fourth.example.com"
])("adds no YouTrack at %j, and says why", async (baseURL) => {
  await openSettings()
  const save = vi.spyOn(SettingsStore, "save")

  await addButton.click()
  if (baseURL) await baseURLInput.fill(baseURL)
  await saveButton.click()

  await expect
    .element(
      page.getByText("Enter an address like https://example.youtrack.cloud")
    )
    .toBeVisible()
  expect(save).not.toHaveBeenCalled()
})

test("fills in the address of the open YouTrack that is not saved yet, and focuses it", async () => {
  await browser.tabs.create({
    url: `${OPEN_ORIGIN}/issue/PROJ-1`,
    active: true
  })
  await openSettings()

  await addButton.click()

  await expect.element(baseURLInput).toHaveValue(OPEN_ORIGIN)
  await expect.element(baseURLInput).toHaveFocus()
})

test("fills in no address of an open YouTrack that is saved", async () => {
  await browser.tabs.create({
    url: `${FIRST.origin}/issue/PROJ-1`,
    active: true
  })
  await openSettings()

  await addButton.click()

  await expect.element(baseURLInput).toHaveValue("")
})

test("links to Account Security of the typed address", async () => {
  await openSettings()

  await addButton.click()
  await baseURLInput.fill("https://fourth.youtrack.cloud")

  await expect
    .element(newYoutrack.getByRole("link", { name: "Account Security" }))
    .toHaveAttribute(
      "href",
      "https://fourth.youtrack.cloud/youtrack/users/me?tab=account-security"
    )
})

test("changes a token, with the saved one to start from, and keeps the YouTrack in its place", async () => {
  await openSettings()

  await card(THIRD).getByRole("button", { name: "Change token" }).click()
  await expect.element(tokenInput).toHaveValue("third-token")
  await expect.element(tokenInput).toHaveFocus()
  await tokenInput.fill("new-token")
  await saveButton.click()

  await expect.element(card(THIRD)).toBeVisible()
  expect((await SettingsStore.read()).all).toEqual([
    FIRST,
    SECOND,
    { ...THIRD, youtrackToken: "new-token" }
  ])
})

test("removes a token that is cleared", async () => {
  await openSettings()

  await card(FIRST).getByRole("button", { name: "Change token" }).click()
  await tokenInput.clear()
  await saveButton.click()

  await expect.element(card(FIRST).getByText("No token.")).toBeVisible()
  expect((await SettingsStore.read()).of(FIRST.origin)?.youtrackToken).toBe("")
})

test("links to Account Security of the YouTrack whose token changes", async () => {
  await openSettings()

  await card(SECOND).getByRole("button", { name: "Add token" }).click()

  await expect
    .element(
      page
        .getByRole("form", { name: "second.youtrack.cloud" })
        .getByRole("link", { name: "Account Security" })
    )
    .toHaveAttribute(
      "href",
      "https://second.youtrack.cloud/youtrack/users/me?tab=account-security"
    )
})

test("forgets what was typed when the form is cancelled", async () => {
  await openSettings()
  await addButton.click()
  await baseURLInput.fill("https://fourth.youtrack.cloud")

  await page.getByRole("button", { name: "Cancel" }).click()

  await expect.element(newYoutrack).not.toBeInTheDocument()
  expect(await YoutrackDraftStore.read(await SettingsStore.read())).toBeNull()
  expect((await SettingsStore.read()).all).toHaveLength(3)
})

test("keeps what was typed for when the popup opens again", async () => {
  await openSettings()
  await addButton.click()
  await baseURLInput.fill("https://fourth.youtrack.cloud")
  await tokenInput.fill("typed-token")

  root.unmount()
  root = createRoot(document.body.appendChild(document.createElement("div")))
  root.render(<Popup />)

  await expect
    .element(baseURLInput)
    .toHaveValue("https://fourth.youtrack.cloud")
  await expect.element(tokenInput).toHaveValue("typed-token")
})

test("cannot change what was typed while it is being saved", async () => {
  const { promise: saved, resolve: finishSave } = Promise.withResolvers<void>()
  vi.spyOn(SettingsStore, "save").mockReturnValueOnce(saved)
  await openSettings()
  await addButton.click()
  await baseURLInput.fill("https://fourth.youtrack.cloud")

  await saveButton.click()

  await expect.element(page.getByText("Saving…")).toBeVisible()
  await expect.element(baseURLInput).toHaveAttribute("readonly")
  await expect.element(saveButton).toBeDisabled()
  finishSave()
  await expect.element(newYoutrack).not.toBeInTheDocument()
})

test("keeps what was typed, and reports why, when it cannot be saved", async () => {
  const saveError = new Error("The storage is full.")
  vi.spyOn(SettingsStore, "save").mockRejectedValueOnce(saveError)
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  await openSettings()
  await addButton.click()
  await baseURLInput.fill("https://fourth.youtrack.cloud")

  await saveButton.click()

  await expect
    .element(page.getByText("The YouTrack could not be saved. Try again."))
    .toBeVisible()
  await expect
    .element(baseURLInput)
    .toHaveValue("https://fourth.youtrack.cloud")
  expect(reportError).toHaveBeenCalledExactlyOnceWith(saveError)
  await saveButton.click()
  await expect.element(newYoutrack).not.toBeInTheDocument()
})

test("removes a YouTrack and its token once that is confirmed", async () => {
  await openSettings()

  await card(FIRST).getByRole("button", { name: "Remove" }).click()
  await expect
    .element(card(FIRST))
    .toHaveTextContent(
      "first.youtrack.cloudRemove this YouTrack and its token?RemoveKeep"
    )
  await card(FIRST).getByRole("button", { name: "Remove" }).click()

  await expect.element(card(FIRST)).not.toBeInTheDocument()
  expect((await SettingsStore.read()).all).toEqual([SECOND, THIRD])
  await expect
    .element(
      card(SECOND).getByText(
        "The address bar opens issues here, and suggests them only with a token."
      )
    )
    .toBeVisible()
})

test("keeps a YouTrack whose removal is not confirmed", async () => {
  await openSettings()

  await card(FIRST).getByRole("button", { name: "Remove" }).click()
  await card(FIRST).getByRole("button", { name: "Keep" }).click()

  await expect
    .element(card(FIRST).getByText("Connected as First user."))
    .toBeVisible()
  expect((await SettingsStore.read()).all).toEqual([FIRST, SECOND, THIRD])
})

test("makes a YouTrack the default", async () => {
  await openSettings()

  await card(THIRD).getByRole("button", { name: "Make default" }).click()

  await expect
    .element(card(THIRD).getByRole("button", { name: "Make default" }))
    .not.toBeInTheDocument()
  expect((await SettingsStore.read()).all).toEqual([THIRD, FIRST, SECOND])
  expect(
    page
      .getByRole("article")
      .elements()
      .map(({ ariaLabel }) => ariaLabel)
  ).toEqual([
    "third.youtrack.cloud",
    "first.youtrack.cloud",
    "second.youtrack.cloud"
  ])
})

async function openSettings() {
  root.render(<Popup />)
  await settingsButton.click()
}

function rejectThird(input: URL, init: RequestInit) {
  return input.origin === THIRD.origin
    ? Promise.resolve(new Response(null, { status: 401 }))
    : youtrack.fetch(input, init)
}

function card({ origin }: { origin: string }) {
  return page.getByRole("article", { name: new URL(origin).host })
}
