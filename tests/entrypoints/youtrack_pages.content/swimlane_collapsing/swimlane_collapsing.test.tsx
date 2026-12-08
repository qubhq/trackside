import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { userEvent } from "vitest/browser"
import { browser } from "wxt/browser"

import { CollapsedBoardsStore } from "~/entrypoints/youtrack_pages.content/swimlane_collapsing/collapsed_boards_store"
import { YoutrackPages } from "~/entrypoints/youtrack_pages.content/youtrack_pages"
import { FEATURE_GROUPS, type FeatureId } from "~/utils/features/feature_groups"
import { FeatureSwitches } from "~/utils/features/feature_switches"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"

import { FakeServiceWorker } from "../../../support/fake_service_worker"

import "@jetbrains/ring-ui-built/components/style.css"

const PAGE_ORIGIN = "https://first.youtrack.cloud"
const OTHER_PAGE_FEATURE_IDS = [
  FEATURE_GROUPS.swimlanes,
  FEATURE_GROUPS.cards,
  FEATURE_GROUPS.linkedIssues,
  FEATURE_GROUPS.issuePage,
  FEATURE_GROUPS.uncategorizedCards,
  FEATURE_GROUPS.tableOfContents
].flatMap(({ featureIds }) => featureIds)
const BOARD_PATH = "/agiles/153-1/current"
const STORAGE_KEY = `collapsed_board_${location.host}/153-1`
const TEST_PATH = location.pathname + location.search

let root: Root
let table: HTMLTableElement
let toolbarButtons: HTMLElement
const onYoutrackToggle = vi.fn<(event: Event) => void>()
const onScroll = vi.fn<(event: Event) => void>()

beforeEach(async () => {
  await Promise.all(
    OTHER_PAGE_FEATURE_IDS.map((id) => FeatureSwitchesStore.save(id, false))
  )
  FakeServiceWorker.start(PAGE_ORIGIN)
  history.replaceState(null, "", BOARD_PATH)
  toolbarButtons = addToolbar()
  table = document.createElement("table")
  table.addEventListener("click", onYoutrackToggle)
  document.body.append(table)
  window.addEventListener("scroll", onScroll)
})

afterEach(async () => {
  root.unmount()
  await vi.waitFor(() => expect(buttonHost()).toBeNull())
  window.removeEventListener("scroll", onScroll)
  document.body.replaceChildren()
  onYoutrackToggle.mockReset()
  onScroll.mockReset()
  history.replaceState(null, "", TEST_PATH)
})

test("shows a button before the other buttons of the toolbar of a board", async () => {
  addSwimlane()

  render()

  await expect.poll(button).not.toBeNull()
  expect(button()?.ariaLabel).toBe("Collapse all swimlanes")
  expect(toolbarButtons.firstElementChild).toBe(buttonHost())
})

test("draws the button like the buttons beside it", async () => {
  addSwimlane()

  render()

  await expect.poll(button).not.toBeNull()
  const { width, height, right } = button()!.getBoundingClientRect()
  expect({ width, height }).toEqual({ width: 48, height: 24 })
  expect(
    toolbarButtons.lastElementChild!.getBoundingClientRect().left - right
  ).toBe(8)
})

test("names the button in a tooltip below it, wherever the toolbar is", async () => {
  toolbarButtons.style.cssText = "position: relative; margin: 40px"
  addSwimlane()
  render()
  await expect.poll(button).not.toBeNull()

  await userEvent.hover(button()!)

  await expect.poll(() => tooltip()?.dataset.testShown).toBe("true")
  expect(tooltip()!.textContent).toBe("Collapse all swimlanes")
  const { left, top } = tooltip()!.getBoundingClientRect()
  expect({ left, top }).toEqual({
    left: button()!.getBoundingClientRect().left,
    top: button()!.getBoundingClientRect().bottom
  })
})

test("adds nothing to the toolbar with the tooltip", async () => {
  addSwimlane()
  render()
  await expect.poll(button).not.toBeNull()
  await userEvent.unhover(button()!)
  await expect.poll(tooltip).toBeNull()
  const { height } = toolbarButtons.getBoundingClientRect()

  await userEvent.hover(button()!)

  await expect.poll(tooltip).not.toBeNull()
  expect(toolbarButtons.getBoundingClientRect().height).toBe(height)
})

test("collapses every swimlane, also the one of uncategorized cards", async () => {
  const swimlanes = [addSwimlane(), addSwimlane(), addUncategorizedSwimlane()]
  render()

  await press()

  await expect
    .poll(() => swimlanes.map(isCollapsed))
    .toEqual([true, true, true])
  expect(swimlanes.map((swimlane) => swimlane.rows[0]!.offsetHeight)).toEqual(
    swimlanes.map((swimlane) => swimlane.offsetHeight)
  )
})

test("turns the arrow of a collapsed swimlane to the right", async () => {
  const swimlane = addSwimlane()
  render()

  await press()

  await expect.poll(() => arrowRotation(swimlane)).toBe("-90deg")
})

test("expands every swimlane when the button is pressed again", async () => {
  const swimlane = addSwimlane()
  render()
  await press()
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)

  await press()

  await expect.poll(() => isCollapsed(swimlane)).toBe(false)
  expect(arrowRotation(swimlane)).toBe("none")
})

test("says on the button whether the swimlanes are collapsed", async () => {
  addSwimlane()
  render()
  await expect.poll(() => button()?.ariaPressed).toBe("false")
  const { backgroundColor } = getComputedStyle(button()!)

  await press()

  await expect.poll(() => button()?.ariaPressed).toBe("true")
  expect(getComputedStyle(button()!).backgroundColor).not.toBe(backgroundColor)
})

test("collapses a swimlane that YouTrack adds later", async () => {
  const swimlane = addSwimlane()
  render()
  await press()
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)

  const later = addSwimlane()

  await expect.poll(() => isCollapsed(later)).toBe(true)
})

test("collapses the swimlanes of a board that was collapsed before", async () => {
  await browser.storage.sync.set({ [STORAGE_KEY]: true })
  const swimlane = addSwimlane()

  render()

  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
  expect(button()?.ariaPressed).toBe("true")
})

test.each([
  ["another board", `${location.host}/153-2`],
  ["the board with this id of another YouTrack", "other.youtrack.cloud/153-1"]
])("collapses no swimlane when only %s is collapsed", async (_, boardId) => {
  await browser.storage.sync.set({ [`collapsed_board_${boardId}`]: true })
  const readBoard = vi.spyOn(browser.storage.sync, "get")
  const swimlane = addSwimlane()

  render()

  await vi.waitFor(() => expect(readBoard).toHaveBeenCalledWith(STORAGE_KEY))
  await expect.poll(button).not.toBeNull()
  expect(isCollapsed(swimlane)).toBe(false)
})

test("follows the user from a collapsed board to another board", async () => {
  await browser.storage.sync.set({ [STORAGE_KEY]: true })
  const swimlane = addSwimlane()
  render()
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)

  history.replaceState(null, "", "/agiles/153-2/current")
  swimlane.remove()
  const other = addSwimlane()

  await expect.poll(() => button()?.ariaPressed).toBe("false")
  expect(isCollapsed(other)).toBe(false)
})

test("collapses nothing on another board before it is read", async () => {
  await browser.storage.sync.set({ [STORAGE_KEY]: true })
  const swimlane = addSwimlane()
  render()
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
  const { promise: neverRead } = Promise.withResolvers<never>()
  const readBoard = vi
    .spyOn(CollapsedBoardsStore, "isCollapsed")
    .mockReturnValue(neverRead)

  history.replaceState(null, "", "/agiles/153-2/current")
  const later = addSwimlane()

  await vi.waitFor(() => expect(readBoard).toHaveBeenCalled())
  await expect.poll(() => button()?.ariaPressed).toBe("false")
  expect([swimlane, later].map(isCollapsed)).toEqual([false, false])
})

test("knows a board by its id, also on the page of a project", async () => {
  await browser.storage.sync.set({ [STORAGE_KEY]: true })
  history.replaceState(null, "", "/projects/PROJ/agiles/153-1/153-9")
  const swimlane = addSwimlane()

  render()

  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
})

test("stores only the boards that are collapsed", async () => {
  addSwimlane()
  render()

  await press()
  await expect.poll(storedBoards).toEqual({ [STORAGE_KEY]: true })
  await expect.poll(() => button()?.ariaPressed).toBe("true")
  await press()

  await expect.poll(storedBoards).toEqual({})
})

test("reports that a board cannot be stored, and leaves it as it is", async () => {
  const saveError = new Error("The storage is full.")
  vi.spyOn(browser.storage.sync, "set").mockRejectedValueOnce(saveError)
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  const swimlane = addSwimlane()
  render()

  await press()

  await vi.waitFor(() =>
    expect(reportError).toHaveBeenCalledExactlyOnceWith(saveError)
  )
  expect(isCollapsed(swimlane)).toBe(false)
  expect(button()?.ariaPressed).toBe("false")
})

test("expands only the collapsed swimlane that is clicked", async () => {
  const swimlanes = [addSwimlane(), addSwimlane(), addUncategorizedSwimlane()]
  render()
  await press()
  await expect.poll(() => swimlanes.every(isCollapsed)).toBe(true)

  clickTitle(swimlanes[1]!)

  expect(swimlanes.map(isCollapsed)).toEqual([true, false, true])
})

test("keeps a swimlane expanded that the user expanded", async () => {
  const swimlane = addSwimlane()
  render()
  await press()
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
  clickTitle(swimlane)

  const later = addSwimlane()

  await expect.poll(() => isCollapsed(later)).toBe(true)
  expect(isCollapsed(swimlane)).toBe(false)
})

test("collapses a swimlane again that is clicked again", async () => {
  const swimlane = addSwimlane()
  render()
  await press()
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
  clickTitle(swimlane)

  clickTitle(swimlane)

  expect(isCollapsed(swimlane)).toBe(true)
})

test("collapses every swimlane again after the button was turned off and on", async () => {
  const swimlane = addSwimlane()
  render()
  await press()
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
  clickTitle(swimlane)

  await press()
  await expect.poll(() => button()?.ariaPressed).toBe("false")
  await press()

  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
})

test("expands the collapsed swimlane in which YouTrack focuses a card", async () => {
  const swimlanes = [addSwimlane(), addSwimlane()]
  const card = swimlanes[1]!.querySelector(".cards td")!
  render()
  await press()
  await expect.poll(() => swimlanes.every(isCollapsed)).toBe(true)

  card.classList.add("yt-agile-card_focused")

  await expect.poll(() => swimlanes.map(isCollapsed)).toEqual([true, false])
  card.classList.remove("yt-agile-card_focused")
  const later = addSwimlane()
  await expect.poll(() => isCollapsed(later)).toBe(true)
  expect(isCollapsed(swimlanes[1]!)).toBe(false)
})

test("collapses also the swimlane in which a card has the focus", async () => {
  const swimlane = addSwimlane()
  swimlane.querySelector(".cards td")!.classList.add("yt-agile-card_focused")
  render()

  await press()

  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
  const later = addSwimlane()
  await expect.poll(() => isCollapsed(later)).toBe(true)
  expect(isCollapsed(swimlane)).toBe(true)
})

test("collapses a swimlane whose issue is resolved after one of its cards had the focus", async () => {
  await turnOn("collapse_resolved_swimlanes")
  const swimlane = addSwimlane()
  const resolved = addSwimlane({ isResolved: true })
  render()
  await expect.poll(() => isCollapsed(resolved)).toBe(true)
  const card = swimlane.querySelector(".cards td")!
  card.classList.add("yt-agile-card_focused")
  await new Promise(requestAnimationFrame)

  swimlane.querySelector(".yt-issue-id")!.classList.add("yt-issue-id_resolved")

  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
})

test("applies no styles while no swimlane is to be collapsed", async () => {
  const styleSheetCount = document.adoptedStyleSheets.length
  const swimlane = addSwimlane()
  render()
  await expect.poll(button).not.toBeNull()
  expect(document.adoptedStyleSheets).toHaveLength(styleSheetCount)

  await press()

  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
  expect(document.adoptedStyleSheets).toHaveLength(styleSheetCount + 1)
})

test("keeps from YouTrack the clicks that collapse and expand here", async () => {
  const swimlane = addSwimlane()
  render()
  await press()
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)

  clickTitle(swimlane)
  clickTitle(swimlane)

  expect(onYoutrackToggle).not.toHaveBeenCalled()
})

test("leaves to YouTrack the click on a swimlane that nothing collapses here", async () => {
  const swimlane = addSwimlane()
  render()
  await expect.poll(button).not.toBeNull()

  clickTitle(swimlane)

  expect(onYoutrackToggle).toHaveBeenCalledOnce()
  expect(isCollapsed(swimlane)).toBe(false)
})

test.each(["a", ".yt-primary-icon-action"])(
  "leaves to YouTrack the click on %s in the title of a collapsed swimlane",
  async (selector) => {
    const swimlane = addSwimlane()
    render()
    await press()
    await expect.poll(() => isCollapsed(swimlane)).toBe(true)

    swimlane
      .querySelector(selector)!
      .firstElementChild!.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true })
      )

    expect(onYoutrackToggle).toHaveBeenCalledOnce()
    expect(isCollapsed(swimlane)).toBe(true)
  }
)

test.each([
  ["a link", "<a></a>"],
  ["a button", "<button></button>"],
  ["the input of a popup", '<div class="ring-popup-popup"><input></div>']
])(
  "keeps a swimlane collapsed when %s in a shadow root of its title is clicked",
  async (_, html) => {
    const swimlane = addSwimlane()
    const host = document.createElement("span")
    host.attachShadow({ mode: "open" }).innerHTML = html
    swimlane.querySelector(".summary")!.append(host)
    render()
    await press()
    await expect.poll(() => isCollapsed(swimlane)).toBe(true)

    host.shadowRoot!.querySelector<HTMLElement>("a, button, input")!.click()

    expect(isCollapsed(swimlane)).toBe(true)
  }
)

test("leaves a click outside of the titles to YouTrack", async () => {
  const swimlane = addSwimlane()
  render()
  await press()
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)

  swimlane.querySelector<HTMLElement>(".js-swimlane-handle")!.click()

  expect(onYoutrackToggle).toHaveBeenCalledOnce()
  expect(isCollapsed(swimlane)).toBe(true)
})

test.each([
  ["a swimlane", addSwimlane],
  ["the swimlane of uncategorized cards", addUncategorizedSwimlane]
])(
  "leaves the arrow of %s as it is that YouTrack collapsed",
  async (_, add) => {
    const swimlane = add()
    collapseInYoutrack(swimlane)
    const other = addSwimlane()
    render()

    await press()

    await expect.poll(() => isCollapsed(other)).toBe(true)
    expect(arrowRotation(swimlane)).toBe("none")
  }
)

test("shows a swimlane that YouTrack collapsed once YouTrack expands it on a click", async () => {
  const swimlane = addSwimlane()
  collapseInYoutrack(swimlane)
  render()
  await press()
  await expect.poll(() => button()?.ariaPressed).toBe("true")
  onYoutrackToggle.mockImplementationOnce(() => expandInYoutrack(swimlane))

  clickTitle(swimlane)

  expect(onYoutrackToggle).toHaveBeenCalledOnce()
  const later = addSwimlane()
  await expect.poll(() => isCollapsed(later)).toBe(true)
  expect(isCollapsed(swimlane)).toBe(false)
})

test("collapses resolved and empty swimlanes only once that is turned on", async () => {
  const swimlanes = [
    addSwimlane({ isResolved: true }),
    addSwimlane({ cards: 0 })
  ]

  render()

  await expect.poll(button).not.toBeNull()
  expect(swimlanes.map(isCollapsed)).toEqual([false, false])
})

test("collapses resolved swimlanes, and no other", async () => {
  await turnOn("collapse_resolved_swimlanes")
  const swimlanes = [
    addSwimlane(),
    addSwimlane({ isResolved: true }),
    addSwimlane({ cards: 0 }),
    addUncategorizedSwimlane()
  ]

  render()

  await expect
    .poll(() => swimlanes.map(isCollapsed))
    .toEqual([false, true, false, false])
})

test("does not take a swimlane with a resolved card for resolved", async () => {
  await turnOn("collapse_resolved_swimlanes")
  const swimlane = addSwimlane()
  const cardId = document.createElement("a")
  cardId.className = "yt-issue-id yt-issue-id_resolved"
  swimlane.querySelector(".cards td")!.append(cardId)
  const resolved = addSwimlane({ isResolved: true })

  render()

  await expect.poll(() => isCollapsed(resolved)).toBe(true)
  expect(isCollapsed(swimlane)).toBe(false)
})

test("collapses a swimlane whose issue is resolved later, until it is not", async () => {
  await turnOn("collapse_resolved_swimlanes")
  const swimlane = addSwimlane()
  render()
  await expect.poll(button).not.toBeNull()
  const issueId = swimlane.querySelector(".yt-issue-id")!

  issueId.classList.add("yt-issue-id_resolved")
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
  issueId.classList.remove("yt-issue-id_resolved")

  await expect.poll(() => isCollapsed(swimlane)).toBe(false)
})

test("collapses swimlanes without cards, and no other", async () => {
  await turnOn("collapse_empty_swimlanes")
  const swimlanes = [
    addSwimlane(),
    addSwimlane({ isResolved: true }),
    addSwimlane({ cards: 0 }),
    addUncategorizedSwimlane(),
    addUncategorizedSwimlane({ cards: 0 })
  ]

  render()

  await expect
    .poll(() => swimlanes.map(isCollapsed))
    .toEqual([false, false, true, false, true])
})

test("collapses a swimlane while it has no cards", async () => {
  await turnOn("collapse_empty_swimlanes")
  const swimlane = addSwimlane({ cards: 0 })
  render()
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)

  cardCount(swimlane).append(cardCounter(1))
  await expect.poll(() => isCollapsed(swimlane)).toBe(false)
  cardCount(swimlane).replaceChildren()

  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
})

test("collapses no swimlane that has not loaded its title", async () => {
  await turnOn("collapse_empty_swimlanes")
  const loading = addSwimlane({ cards: 0 })
  cardCount(loading).remove()
  const empty = addSwimlane({ cards: 0 })

  render()

  await expect.poll(() => isCollapsed(empty)).toBe(true)
  expect(isCollapsed(loading)).toBe(false)
})

test("collapses resolved swimlanes also when every swimlane is expanded with the button", async () => {
  await turnOn("collapse_resolved_swimlanes")
  const swimlanes = [addSwimlane(), addSwimlane({ isResolved: true })]
  render()
  await press()
  await expect.poll(() => swimlanes.map(isCollapsed)).toEqual([true, true])

  await press()

  await expect.poll(() => swimlanes.map(isCollapsed)).toEqual([false, true])
})

test("follows the switches of the features", async () => {
  const swimlanes = [
    addSwimlane({ isResolved: true }),
    addSwimlane({ cards: 0 })
  ]
  render()
  await expect.poll(button).not.toBeNull()

  await turnOn("collapse_resolved_swimlanes")
  await expect.poll(() => swimlanes.map(isCollapsed)).toEqual([true, false])
  await turnOn("collapse_empty_swimlanes")
  await expect.poll(() => swimlanes.map(isCollapsed)).toEqual([true, true])
  await FeatureSwitchesStore.save("collapse_resolved_swimlanes", false)

  await expect.poll(() => swimlanes.map(isCollapsed)).toEqual([false, true])
})

test("keeps a swimlane expanded when another feature is turned off", async () => {
  await browser.storage.sync.set({ [STORAGE_KEY]: true })
  const swimlane = addSwimlane()
  render()
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
  clickTitle(swimlane)
  const readSwitches = vi.spyOn(FeatureSwitchesStore, "read")

  await FeatureSwitchesStore.save("address_bar_search", false)

  await vi.waitFor(() => expect(readSwitches).toHaveResolved())
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(isCollapsed(swimlane)).toBe(false)
})

test("shows no button, and collapses nothing with it, when it is turned off", async () => {
  await browser.storage.sync.set({ [STORAGE_KEY]: true })
  await turnOn("collapse_empty_swimlanes")
  const swimlanes = [addSwimlane(), addSwimlane({ cards: 0 })]
  render()
  await expect.poll(() => swimlanes.map(isCollapsed)).toEqual([true, true])

  await FeatureSwitchesStore.save("collapse_all_swimlanes", false)

  await expect.poll(() => swimlanes.map(isCollapsed)).toEqual([false, true])
  expect(button()).toBeNull()
})

test("leaves the page alone when every feature is turned off", async () => {
  await browser.storage.sync.set({ [STORAGE_KEY]: true })
  const styleSheetCount = document.adoptedStyleSheets.length
  const swimlane = addSwimlane()
  render()
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)

  await FeatureSwitchesStore.save("collapse_all_swimlanes", false)

  await expect.poll(() => isCollapsed(swimlane)).toBe(false)
  await expect.poll(buttonHost).toBeNull()
  expect(document.adoptedStyleSheets).toHaveLength(styleSheetCount)
  expect(document.querySelector("[data-trackside-collapsed]")).toBeNull()
  clickTitle(swimlane)
  expect(onYoutrackToggle).toHaveBeenCalledOnce()
})

test("collapses nothing before the feature switches are read", async () => {
  await browser.storage.sync.set({ [STORAGE_KEY]: true })
  const { promise: featureSwitches, resolve: finishRead } =
    Promise.withResolvers<FeatureSwitches>()
  const read = vi
    .spyOn(FeatureSwitchesStore, "read")
    .mockReturnValueOnce(featureSwitches)
  const swimlane = addSwimlane()
  const observe = vi.spyOn(MutationObserver.prototype, "observe")

  render()

  await vi.waitFor(() => expect(read).toHaveBeenCalledOnce())
  expect(observe).not.toHaveBeenCalled()
  expect(isCollapsed(swimlane)).toBe(false)
  finishRead(new FeatureSwitches())
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
})

test.each([
  ["without swimlanes", () => {}],
  ["whose only swimlane cannot be expanded", addSwimlaneWithoutArrow]
])("shows no button on a board %s", async (_, add) => {
  add()
  const observe = vi.spyOn(MutationObserver.prototype, "observe")

  render()

  await vi.waitFor(() => expect(observe).toHaveBeenCalled())
  expect(buttonHost()).toBeNull()
})

test("never collapses a swimlane that cannot be expanded", async () => {
  await browser.storage.sync.set({ [STORAGE_KEY]: true })
  const withoutArrow = addSwimlaneWithoutArrow()
  const swimlane = addSwimlane()

  render()

  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
  expect(isCollapsed(withoutArrow)).toBe(false)
})

test("shows no button on a page that is no board", async () => {
  history.replaceState(null, "", "/issues")
  addSwimlane()
  const observe = vi.spyOn(MutationObserver.prototype, "observe")

  render()

  await vi.waitFor(() => expect(observe).toHaveBeenCalled())
  expect(buttonHost()).toBeNull()
})

test("removes the button when the board shows no swimlanes any more", async () => {
  const swimlane = addSwimlane()
  render()
  await expect.poll(button).not.toBeNull()

  swimlane.remove()

  await expect.poll(buttonHost).toBeNull()
  addSwimlane()
  await expect.poll(button).not.toBeNull()
})

test("hides the button while YouTrack hides the board, and keeps what is expanded", async () => {
  const swimlane = addSwimlane()
  render()
  await press()
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
  clickTitle(swimlane)

  table.classList.add("ng-hide")
  await expect.poll(buttonHost).toBeNull()
  table.classList.remove("ng-hide")

  await expect.poll(() => button()?.ariaPressed).toBe("true")
  expect(isCollapsed(swimlane)).toBe(false)
})

test("shows the button in the toolbar that replaces the first one", async () => {
  addSwimlane()
  render()
  await expect.poll(button).not.toBeNull()

  toolbarButtons.remove()
  toolbarButtons = addToolbar()

  await expect
    .poll(() => toolbarButtons.firstElementChild?.localName)
    .toBe("swimlane-collapsing")
  expect(document.querySelectorAll("swimlane-collapsing")).toHaveLength(1)
})

test("keeps the swimlanes of a board collapsed whose toolbar is hidden", async () => {
  await browser.storage.sync.set({ [STORAGE_KEY]: true })
  const swimlane = addSwimlane()
  render()
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)

  toolbarButtons.remove()

  const later = addSwimlane()
  await expect.poll(() => isCollapsed(later)).toBe(true)
  expect(isCollapsed(swimlane)).toBe(true)
})

test("lets YouTrack load the swimlanes that come into view", async () => {
  const swimlane = addSwimlane()
  render()
  await expect.poll(button).not.toBeNull()
  onScroll.mockImplementation(() => expect(isCollapsed(swimlane)).toBe(true))
  onScroll.mockClear()

  await press()
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
  expect(onScroll).toHaveBeenCalledOnce()

  addSwimlane()
  await vi.waitFor(() => expect(onScroll).toHaveBeenCalledTimes(2))
})

test("sends no scroll event while nothing new is collapsed", async () => {
  const swimlane = addSwimlane()
  render()
  await press()
  await expect.poll(() => isCollapsed(swimlane)).toBe(true)
  onScroll.mockClear()

  swimlane.classList.add("js-animated")
  await new Promise(requestAnimationFrame)
  clickTitle(swimlane)
  await new Promise(requestAnimationFrame)

  expect(onScroll).not.toHaveBeenCalled()
})

function render() {
  root = createRoot(document.createElement("div"))
  root.render(<YoutrackPages pageOrigin={PAGE_ORIGIN} />)
}

async function press() {
  await expect.poll(button).not.toBeNull()
  button()!.click()
}

async function storedBoards() {
  const stored = await browser.storage.sync.get()

  return Object.fromEntries(
    Object.entries(stored).filter(([key]) => key.startsWith("collapsed_board_"))
  )
}

function turnOn(id: FeatureId) {
  return FeatureSwitchesStore.save(id, true)
}

function buttonHost() {
  return document.querySelector("swimlane-collapsing")
}

function button() {
  return buttonHost()?.shadowRoot!.querySelector("button") ?? null
}

function tooltip() {
  return (
    buttonHost()?.shadowRoot!.querySelector<HTMLElement>(
      "[data-test~=ring-popup]"
    ) ?? null
  )
}

function addToolbar() {
  const buttons = document.createElement("div")
  buttons.className = "yt-agile-board__toolbar__actions"
  const otherButton = document.createElement("button")
  buttons.append(otherButton)
  document.body.prepend(buttons)
  return buttons
}

type SwimlaneState = { cards?: number; isResolved?: boolean }

function addSwimlane({ cards = 2, isResolved = false }: SwimlaneState = {}) {
  const swimlane = swimlaneOf(
    "yt-agile-board-swimlane",
    `<i class="js-swimlane-handle">⠿</i>
    <span class="yt-agile-table__row-title__summary__text">
      <rg-icon><span><svg width="16" height="16"></svg></span></rg-icon>
      <span>
        <span class="summary">First summary</span>
        <a data-test="yt-agile-board-swimlane__issue-id" class="yt-issue-id"><b>PROJ-1</b></a>
        <span class="yt-primary-icon-action"><b>Edit</b></span>
      </span>
    </span>`,
    cards
  )
  swimlane
    .querySelector(".yt-issue-id")!
    .classList.toggle("yt-issue-id_resolved", isResolved)
  return swimlane
}

function addUncategorizedSwimlane({ cards = 2 }: SwimlaneState = {}) {
  return swimlaneOf(
    "yt-agile-board-swimlane__orphan",
    `<span class="yt-agile-table__row-title__summary__text">
      <rg-icon><span><svg width="16" height="16"></svg></span></rg-icon>
      <span class="yt-agile-table__row-title__summary__text summary">Uncategorized Cards</span>
    </span>`,
    cards
  )
}

function addSwimlaneWithoutArrow() {
  return swimlaneOf("yt-agile-board-swimlane__orphan", "", 2)
}

function swimlaneOf(dataTest: string, title: string, cards: number) {
  const swimlane = document.createElement("tbody")
  swimlane.dataset.test = dataTest
  swimlane.innerHTML = `
    <tr><td><div class="title">${title}<div class="yt-agile-table__row-title__tasks-count"></div></div></td></tr>
    <tr class="cards"><td>Cards</td></tr>
    <tr class="cards"><td>Show more cards</td></tr>`
  if (cards > 0) cardCount(swimlane).append(cardCounter(cards))
  table.append(swimlane)
  return swimlane
}

function cardCount(swimlane: Element) {
  return swimlane.querySelector(".yt-agile-table__row-title__tasks-count")!
}

function cardCounter(cards: number) {
  const counter = document.createElement("span")
  counter.textContent = `${cards} cards`
  return counter
}

function collapseInYoutrack(swimlane: Element) {
  const cell = document.createElement("div")
  cell.className = "yt-collapsed-swimlane"
  const title = swimlane.querySelector(".title")!
  title.replaceWith(cell)
  cell.append(title)
  hideCards(swimlane, true)
}

function expandInYoutrack(swimlane: Element) {
  const cell = swimlane.querySelector(".yt-collapsed-swimlane")!
  cell.replaceWith(...cell.childNodes)
  hideCards(swimlane, false)
}

function hideCards(swimlane: Element, areHidden: boolean) {
  for (const row of swimlane.querySelectorAll<HTMLElement>(".cards")) {
    row.hidden = areHidden
  }
}

function clickTitle(swimlane: Element) {
  swimlane
    .querySelector(".summary")!
    .dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }))
}

function isCollapsed(swimlane: Element) {
  const cards = [...swimlane.querySelectorAll<HTMLElement>(".cards")]
  const areHidden = cards.map(({ offsetHeight }) => offsetHeight === 0)

  return areHidden.every(Boolean)
}

function arrowRotation(swimlane: Element) {
  return getComputedStyle(swimlane.querySelector("rg-icon svg")!).rotate
}
