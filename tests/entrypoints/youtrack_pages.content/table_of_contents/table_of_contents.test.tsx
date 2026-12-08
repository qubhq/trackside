import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, test } from "vitest"
import { userEvent } from "vitest/browser"

import { YoutrackPages } from "~/entrypoints/youtrack_pages.content/youtrack_pages"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"

import "@jetbrains/ring-ui-built/components/style.css"

const PAGE_ORIGIN = "https://first.youtrack.cloud"
const TEST_PATH = location.pathname + location.search
const WIDE_PAGE = 1600
const NARROW_PAGE = 1100
const ISSUE_WIDTH = 1000
const ISSUE_WITH_PADDING = ISSUE_WIDTH + 64
const LIST_WIDTH = 240
const SCROLL_MARGIN = 40

let root: Root
let page: HTMLElement

beforeEach(() => {
  history.replaceState(null, "", "/issue/PROJ-1/Pings")
  page = addIssuePage()
})

afterEach(async () => {
  root.unmount()
  await expect.poll(hosts).toEqual([])
  document.body.replaceChildren()
  document.body.removeAttribute("style")
  history.replaceState(null, "", TEST_PATH)
  scrollTo(0, 0)
})

test("lists the summary and the headings of the description on the left of the issue", async () => {
  render()

  await expect
    .poll(marginEntries)
    .toEqual([
      "Pings to the guests",
      "Business context",
      "  Problem",
      "  Intent",
      "Description",
      "  Pinging guests"
    ])
  expect(margin()!.inert).toBe(false)
  expect(rightOf(margin()!.querySelector("nav")!)).toBe(
    leftOf(description()) - 32
  )
})

test("centers the issue and its table of contents together", async () => {
  render()

  await expect.poll(marginEntries).not.toEqual([])
  await expect.poll(() => imbalanceBeside(margin()!)).toBeCloseTo(0, 0)
})

test("makes room for the table of contents with the space on the right of the issue", async () => {
  page.style.width = `${ISSUE_WITH_PADDING + LIST_WIDTH + 60}px`
  expect(leftOf(issue()) - leftOf(page)).toBeLessThan(LIST_WIDTH)

  render()

  await expect.poll(() => margin()?.inert).toBe(false)
  await expect.poll(() => imbalanceBeside(margin()!)).toBeCloseTo(0, 0)
  expect(menuButton()).toBeNull()
})

test("moves the issue as a whole, and changes no size of it", async () => {
  const before = sizesInIssue()

  render()

  await expect.poll(() => imbalanceBeside(margin()!)).toBeCloseTo(0, 0)
  expect(sizesInIssue()).toEqual(before)
})

test("leaves the issue where YouTrack centers it while the margin has no room", async () => {
  page.style.width = `${NARROW_PAGE}px`

  render()

  await expect.poll(menuButton).not.toBeNull()
  expect(imbalanceBeside(issue())).toBeCloseTo(0, 0)
})

test("centers the issue alone again once it is turned off", async () => {
  const marginOfYoutrack = issue().style.marginInlineStart
  render()
  await expect.poll(() => imbalanceBeside(margin()!)).toBeCloseTo(0, 0)

  await FeatureSwitchesStore.save("issue_table_of_contents", false)

  await expect.poll(() => imbalanceBeside(issue())).toBeCloseTo(0, 0)
  expect(issue().style.marginInlineStart).toBe(marginOfYoutrack)
})

test("marks the summary until the page is scrolled to a heading", async () => {
  render()

  await expect.poll(() => currentEntry(margin())).toBe("Pings to the guests")
})

test("marks the heading that the page is scrolled to", async () => {
  render()
  await expect.poll(marginEntries).not.toEqual([])

  scrollTo(0, heading("intent").offsetTop - SCROLL_MARGIN)

  await expect.poll(() => currentEntry(margin())).toBe("Intent")
})

test("scrolls to a heading on a click, and marks it", async () => {
  render()
  await expect.poll(marginEntries).not.toEqual([])

  await userEvent.click(entryLink("Description"))

  await expect
    .poll(() => heading("description").getBoundingClientRect().top)
    .toBeCloseTo(SCROLL_MARGIN, 0)
  expect(currentEntry(margin())).toBe("Description")
  expect(document.activeElement).toBe(heading("description"))
})

test("opens the details that hide a heading before scrolling to it", async () => {
  render()
  await expect.poll(marginEntries).not.toEqual([])

  await userEvent.click(entryLink("Pinging guests"))

  await expect
    .poll(() => heading("pinging-guests").getBoundingClientRect().top)
    .toBeCloseTo(SCROLL_MARGIN, 0)
  expect(heading("pinging-guests").closest("details")!.open).toBe(true)
})

test("scrolls back to the top with the summary", async () => {
  render()
  await expect.poll(marginEntries).not.toEqual([])
  scrollTo(0, heading("description").offsetTop)

  await userEvent.click(entryLink("Pings to the guests"))

  await expect.poll(() => scrollY).toBe(0)
})

test("leaves a click with a modifier key to the link", async () => {
  render()
  await expect.poll(marginEntries).not.toEqual([])
  const link = entryLink("Description")
  link.addEventListener("click", (event) => event.preventDefault())

  await userEvent.click(link, { modifiers: ["Shift"] })

  expect(scrollY).toBe(0)
  expect(link.getAttribute("href")).toBe("#description")
})

test("shows a button among the buttons of the summary where the margin has no room", async () => {
  page.style.width = `${NARROW_PAGE}px`

  render()

  await expect.poll(menuButton).not.toBeNull()
  expect(margin()!.inert).toBe(true)
  expect(menuButton()!.ariaLabel).toBe("Show table of contents")
  expect(toolbar().children[1]).toBe(toolbarHost())
  expect(leftOf(fullWidthButton()) - rightOf(menuButton()!)).toBe(16)
})

test("lists the same in the menu of the button, and scrolls to the heading chosen there", async () => {
  page.style.width = `${NARROW_PAGE}px`
  render()
  await expect.poll(menuButton).not.toBeNull()

  await userEvent.click(menuButton()!)

  await expect
    .poll(() => entries(menu()))
    .toEqual([
      "Pings to the guests",
      "Business context",
      "  Problem",
      "  Intent",
      "Description",
      "  Pinging guests"
    ])
  await userEvent.click(entryLink("Intent", menu()))
  await expect
    .poll(() => heading("intent").getBoundingClientRect().top)
    .toBeCloseTo(SCROLL_MARGIN, 0)
  await expect.poll(menu).toBeNull()
})

test("scrolls only the box that scrolls the description, as in the pop-up over a board", async () => {
  const area = putDescriptionInScrollingArea()
  render()
  await expect.poll(menuButton).not.toBeNull()
  await userEvent.click(menuButton()!)

  await userEvent.click(entryLink("Intent", menu()))

  await expect
    .poll(() => topOf(heading("intent")) - topOf(area))
    .toBeCloseTo(SCROLL_MARGIN, 0)
  expect(scrollY).toBe(0)
  await userEvent.click(menuButton()!)
  await expect.poll(() => currentEntry(menu())).toBe("Intent")
})

test("scrolls the box of the description back to its top with the summary", async () => {
  const area = putDescriptionInScrollingArea()
  area.scrollTop = heading("description").offsetTop
  render()
  await expect.poll(menuButton).not.toBeNull()
  await userEvent.click(menuButton()!)

  await userEvent.click(entryLink("Pings to the guests", menu()))

  await expect.poll(() => area.scrollTop).toBe(0)
})

test("moves to the button when the page gets narrower, and back", async () => {
  render()
  await expect.poll(marginEntries).not.toEqual([])
  expect(menuButton()).toBeNull()

  page.style.width = `${NARROW_PAGE}px`
  await expect.poll(menuButton).not.toBeNull()
  expect(margin()!.inert).toBe(true)

  page.style.width = `${WIDE_PAGE}px`
  await expect.poll(menuButton).toBeNull()
  expect(margin()!.inert).toBe(false)
})

test("puts a gap between the buttons of the summary while it is on", async () => {
  render()

  await expect.poll(() => getComputedStyle(toolbar()).columnGap).toBe("16px")

  await FeatureSwitchesStore.save("issue_table_of_contents", false)
  await expect.poll(() => getComputedStyle(toolbar()).columnGap).toBe("normal")
})

test("shows nothing for a description without headings", async () => {
  for (const withId of description().querySelectorAll("[id]")) {
    withId.removeAttribute("id")
  }

  render()

  await expect.poll(hosts).toHaveLength(2)
  expect(margin()).toBeNull()
  expect(menuButton()).toBeNull()
})

test("follows the headings of a description that changes", async () => {
  render()
  await expect.poll(marginEntries).toHaveLength(6)

  description().append(headingElement("h2", "risks", "Risks"), paragraph())
  heading("problem").remove()

  await expect
    .poll(marginEntries)
    .toEqual([
      "Pings to the guests",
      "Business context",
      "  Intent",
      "Description",
      "  Pinging guests",
      "Risks"
    ])
})

test("shows nothing while it is turned off", async () => {
  await FeatureSwitchesStore.save("issue_table_of_contents", false)
  page.style.width = `${NARROW_PAGE}px`

  render()

  await new Promise((resolve) => setTimeout(resolve, 100))
  expect(hosts()).toEqual([])
})

function render() {
  root = createRoot(document.createElement("div"))
  root.render(<YoutrackPages pageOrigin={PAGE_ORIGIN} />)
}

function addIssuePage() {
  const ticketContent = element("div", { "data-test": "ticket-content" })
  ticketContent.style.cssText = `display: flex; width: ${WIDE_PAGE}px`
  const container = element("div", { "data-test": "issue-container" })
  container.style.cssText = `width: ${ISSUE_WIDTH}px; margin-inline: auto; padding-inline: 32px`
  const view = element("div", { "data-test": "view-mode" })
  const issueRow = element("div")
  issueRow.style.display = "flex"
  const content = element("div")
  content.style.flex = "1"
  const fields = element("aside", { "data-test": "fields-sidebar-wrapper" })
  fields.style.width = "240px"

  content.append(summaryWithToolbar(), descriptionWithHeadings())
  issueRow.append(content, fields)
  view.append(issueRow)
  container.append(view)
  ticketContent.append(container)
  document.body.append(ticketContent)

  return ticketContent
}

function summaryWithToolbar() {
  const header = element("div")
  header.style.display = "flex"
  const summary = element("h1", { "data-test": "ticket-summary" })
  summary.textContent = "Pings to the guests"
  const bar = element("div", { "data-test": "issue-toolbar" })
  bar.style.cssText =
    "display: flex; justify-content: space-between; flex-grow: 1"
  const actions = element("div")
  actions.append(element("button", { "aria-label": "Show more" }))
  const fullWidth = element("span")
  fullWidth.append(element("button", { "aria-label": "Full width" }))
  bar.append(actions, fullWidth)
  header.append(summary, bar)

  return header
}

function descriptionWithHeadings() {
  const body = element("section", { "data-test": "ticket-body" })
  const details = element("details")
  details.append(
    element("summary"),
    headingElement("h3", "pinging-guests", "Pinging guests"),
    paragraph()
  )
  body.append(
    headingElement("h2", "business-context", "Business context"),
    paragraph(),
    headingElement("h3", "problem", "Problem"),
    paragraph(),
    headingElement("h3", "intent", "Intent"),
    paragraph(),
    headingElement("h2", "description", "Description"),
    details,
    paragraph()
  )

  return body
}

function headingElement(tagName: string, id: string, text: string) {
  const created = element(tagName, { id, tabindex: "-1" })
  created.style.scrollMarginTop = `${SCROLL_MARGIN}px`
  created.append(
    document.createComment("pos:3"),
    `${text} `,
    element("a", { href: `/issue/PROJ-1#${id}` })
  )
  created.lastElementChild!.textContent = "#"

  return created
}

function putDescriptionInScrollingArea() {
  page.style.width = `${NARROW_PAGE}px`
  document.body.style.paddingBottom = "3000px"
  const area = element("div")
  area.style.cssText = "height: 400px; overflow-y: auto"
  const body = description()
  body.replaceWith(area)
  area.append(body)

  return area
}

function paragraph() {
  const text = element("p")
  text.style.height = "800px"

  return text
}

function element(tagName: string, attributes: Record<string, string> = {}) {
  const created = document.createElement(tagName)
  for (const [name, value] of Object.entries(attributes)) {
    created.setAttribute(name, value)
  }

  return created
}

function hosts() {
  return [...document.querySelectorAll("table-of-contents")]
}

function marginHost() {
  return document.querySelector("table-of-contents[data-place=issue_margin]")
}

function toolbarHost() {
  return document.querySelector("table-of-contents[data-place=issue_toolbar]")
}

function margin() {
  return (
    marginHost()?.shadowRoot?.querySelector<HTMLElement>(
      ".table-of-contents"
    ) ?? null
  )
}

function menuButton() {
  return toolbarHost()?.shadowRoot?.querySelector("button") ?? null
}

function menu() {
  return (
    toolbarHost()?.shadowRoot?.querySelector<HTMLElement>(
      "[data-test~=ring-popup]"
    ) ?? null
  )
}

function entryRows(list: Element | null) {
  return [...(list?.querySelectorAll("[role=row]") ?? [])].filter((row) =>
    row.querySelector("a")
  )
}

function marginEntries() {
  return entries(margin())
}

function entries(list: Element | null) {
  return entryRows(list).map((row) => {
    const entry = row.querySelector<HTMLElement>("[data-test~=ring-tooltip]")!
    const indent = parseFloat(getComputedStyle(entry).paddingInlineStart) / 8

    return " ".repeat(indent) + row.textContent.trim()
  })
}

function currentEntry(list: Element | null) {
  return entryRows(list)
    .find((row) => row.ariaSelected === "true")
    ?.textContent.trim()
}

function entryLink(text: string, list: Element | null = margin()) {
  const row = entryRows(list).find(
    (entryRow) => entryRow.textContent.trim() === text
  )

  return row!.querySelector("a")!
}

function heading(id: string) {
  return document.getElementById(id)!
}

function contentRow() {
  return document.querySelector(
    "[data-test=view-mode] > :has(> [data-test=fields-sidebar-wrapper])"
  )!
}

function description() {
  return document.querySelector<HTMLElement>("[data-test=ticket-body]")!
}

function issue() {
  return document.querySelector<HTMLElement>("[data-test=issue-container]")!
}

function sizesInIssue() {
  return [contentRow(), description(), fieldsPanel()].map((of) => {
    const { width, height } = of.getBoundingClientRect()
    return { width, height, left: leftOf(of) - leftOf(issue()) }
  })
}

function imbalanceBeside(leftmost: Element) {
  return leftOf(leftmost) - leftOf(page) - (rightOf(page) - rightOf(issue()))
}

function fieldsPanel() {
  return document.querySelector("[data-test=fields-sidebar-wrapper]")!
}

function toolbar() {
  return document.querySelector<HTMLElement>("[data-test=issue-toolbar]")!
}

function fullWidthButton() {
  return document.querySelector("[aria-label='Full width']")!
}

function topOf(of: Element) {
  return of.getBoundingClientRect().top
}

function leftOf(of: Element) {
  return of.getBoundingClientRect().left
}

function rightOf(of: Element) {
  return of.getBoundingClientRect().right
}
