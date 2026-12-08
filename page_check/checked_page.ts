import type { Browser, Page, Route } from "playwright"

import type { FeatureId } from "~/utils/features/feature_groups"

import { PublicYoutrack } from "./public_youtrack"
import { SETTINGS_ORIGIN } from "./settings_origin"

type Stored = Record<string, unknown>

type StorageChangeListener = (changes: Stored) => void

type MessageListener = (
  message: unknown,
  sender: { origin: string },
  sendResponse: (response: unknown) => void
) => unknown

const API_PATH = "/youtrack/api/"
const ISSUE_PATH = /^issues\/([^/]+)/
const SWIMLANE_REQUESTS = /\/board\/(swimlanes|orphanRow)/
const SUBTASK_LIST =
  "issue-facts[data-place=swimlane] [data-test~=ring-select__focus]"
const SUBTASK_LABEL = "issue-facts [data-test=ring-list-item-label]"
const SUBTASK = "issue-facts [data-test~=ring-list-item]"
const CARD_ID = "[data-test=yt-agile-board-card__id]"
const POP_UP = "[data-test~=ring-dialog] [data-test=reporter-info]"
const TABLE_OF_CONTENTS_BUTTON =
  "table-of-contents[data-place=issue_toolbar] button"

export class CheckedPage {
  private readonly errors: string[] = []
  private readonly requestedIssueIds = new Set<string>()
  private requestsWithoutLogin = 0
  private readonly savedSwimlanes: string[] = []

  private constructor(private readonly page: Page) {}

  static async open(
    browser: Browser,
    path: string,
    pagesScript: string,
    turnedOnFeatureIds: FeatureId[] = []
  ) {
    const page = await browser.newPage()
    const checkedPage = new CheckedPage(page)

    page.on("pageerror", ({ message }) => checkedPage.errors.push(message))
    await page.route(`${SETTINGS_ORIGIN}${API_PATH}**`, (route) =>
      checkedPage.forwardRequest(route)
    )
    await page.route(SWIMLANE_REQUESTS, (route) =>
      checkedPage.keepFromSaving(route)
    )
    await page.addInitScript(startBrowser, {
      origin: SETTINGS_ORIGIN,
      local: {
        base_url: JSON.stringify(SETTINGS_ORIGIN),
        youtrack_token: JSON.stringify("page-check")
      },
      sync: Object.fromEntries(
        turnedOnFeatureIds.map((id) => [`feature_${id}`, true])
      )
    })
    await page.goto(new URL(path, PublicYoutrack.origin).href)
    await page.addScriptTag({ content: pagesScript })

    return checkedPage
  }

  async facts(place: string, issueIds: string[]) {
    const labels = await this.page
      .locator(`issue-facts[data-place=${place}]`)
      .evaluateAll((hosts) =>
        hosts.map(({ shadowRoot }) =>
          shadowRoot?.querySelector("span")?.textContent.trim()
        )
      )

    return {
      issueIdsNotRequested: issueIds.filter(
        (issueId) => !this.requestedIssueIds.has(issueId)
      ),
      hostsWithFacts: labels.filter(Boolean).length,
      requestsWithoutLogin: this.requestsWithoutLogin,
      errors: this.errors
    }
  }

  async openPopUp(issueId: string) {
    await this.page
      .getByText(issueId, { exact: true })
      .locator("+ .yt-primary-icon-action")
      .click()
  }

  async chooseSubtaskWithCard() {
    await this.page.locator(SUBTASK_LIST).first().click()
    await this.page.locator(SUBTASK_LABEL).first().waitFor()
    const labels = await this.page.locator(SUBTASK_LABEL).allTextContents()
    const cardIds = await this.page.locator(CARD_ID).allTextContents()
    const subtaskIds = labels.map((label) => label.split(":")[0] ?? "")
    const index = subtaskIds.findIndex((issueId) =>
      cardIds.some((cardId) => cardId.trim() === issueId)
    )
    if (index === -1) return null

    await this.page.locator(SUBTASK).nth(index).click()
    return subtaskIds[index] ?? null
  }

  async issueIdOfPopUp() {
    const isOpen = await this.page.locator(POP_UP).isVisible()

    return isOpen ? new URL(this.page.url()).searchParams.get("issue") : null
  }

  async cardsInView() {
    const cards = await this.page.evaluate(() =>
      [...document.querySelectorAll(".yt-agile-card__summary")].flatMap(
        (summary) => {
          const { top, bottom } = summary.getBoundingClientRect()
          const isInView =
            summary.checkVisibility() && top >= 0 && bottom <= innerHeight
          const isResolved = summary.querySelector(".yt-issue-id_resolved")
          const host = summary.querySelector("issue-facts")

          return isInView && !isResolved
            ? [{ hasFacts: Boolean(host?.shadowRoot?.textContent.trim()) }]
            : []
        }
      )
    )

    return {
      areThere: cards.length > 0,
      withoutFacts: cards.filter(({ hasFacts }) => !hasFacts).length
    }
  }

  async uncategorizedRow() {
    const badges = this.page.locator("[data-place=uncategorized_title] .badge")
    const lines = this.page.locator("[data-place=uncategorized_card] .line")

    return {
      badges: await badges.allTextContents(),
      parents: await lines.allTextContents()
    }
  }

  async resize(width: number) {
    await this.page.setViewportSize({ width, height: 1000 })
  }

  async openTableOfContents() {
    await this.page.locator(TABLE_OF_CONTENTS_BUTTON).click()
  }

  tableOfContents(place: "issue_margin" | "issue_toolbar") {
    return this.page.evaluate((hostPlace) => {
      const summary = document
        .querySelector("[data-test=ticket-summary]")
        ?.textContent.trim()
      const headings = [
        ...document.querySelectorAll(
          "[data-test=ticket-body] :is(h1, h2, h3, h4, h5, h6)[id]"
        )
      ].map(({ textContent }) => textContent.replace(/\s*#$/, "").trim())
      const root = document.querySelector(
        `table-of-contents[data-place=${hostPlace}]`
      )?.shadowRoot
      const list = root?.querySelector(
        ".table-of-contents:not([inert]), [data-test~=ring-popup]"
      )
      const listed = [...(list?.querySelectorAll("[role=row] a") ?? [])].map(
        ({ textContent }) => textContent.trim()
      )

      return {
        hasHeadings: headings.length > 0,
        listsThem: listed.join("\n") === [summary, ...headings].join("\n")
      }
    }, place)
  }

  async collapseSwimlanes() {
    await this.page
      .getByRole("button", { name: "Collapse all swimlanes" })
      .click()
  }

  issueIdsOfCollapsedSwimlanes() {
    return this.page.evaluate(() =>
      [...document.querySelectorAll("tbody")].flatMap((swimlane) => {
        const issueId = swimlane.querySelector(
          "[data-test=yt-agile-board-swimlane__issue-id]"
        )
        const cards = [...swimlane.rows].slice(1)
        const isCollapsed = cards.every((row) => !row.checkVisibility())

        return issueId && cards.length > 0 && isCollapsed
          ? [issueId.textContent.trim()]
          : []
      })
    )
  }

  swimlaneSaves() {
    return this.savedSwimlanes
  }

  async close() {
    await this.page.close()
  }

  private async keepFromSaving(route: Route) {
    const request = route.request()
    if (request.method() === "GET") return route.continue()

    this.savedSwimlanes.push(request.url())
    await route.abort()
  }

  private async forwardRequest(route: Route) {
    const request = route.request()
    const { pathname, search } = new URL(request.url())
    const resource = pathname.replace(API_PATH, "")
    const [, issueId] = ISSUE_PATH.exec(resource) ?? []
    if (issueId) this.requestedIssueIds.add(decodeURIComponent(issueId))
    if (!request.headers().authorization?.startsWith("Bearer ")) {
      this.requestsWithoutLogin += 1
    }

    const url = PublicYoutrack.resourceURL(resource)
    url.search = search
    const response = await fetch(url)

    await route.fulfill({
      status: response.status,
      contentType: "application/json",
      headers: { "Access-Control-Allow-Origin": "*" },
      body: await response.text()
    })
  }
}

function startBrowser(started: {
  origin: string
  local: Stored
  sync: Stored
}) {
  const storageArea = (stored: Stored) => {
    const listeners = new Set<StorageChangeListener>()

    return {
      get: () => Promise.resolve({ ...stored }),
      set(items: Stored) {
        Object.assign(stored, items)
        for (const listener of listeners) listener(items)
        return Promise.resolve()
      },
      onChanged: {
        addListener: (listener: StorageChangeListener) =>
          listeners.add(listener),
        removeListener: (listener: StorageChangeListener) =>
          listeners.delete(listener)
      }
    }
  }

  const messageListeners = new Set<MessageListener>()
  const runtime = {
    id: "page-check",
    sendMessage: (message: unknown) =>
      new Promise((resolve) => {
        const sender = { origin: started.origin }
        for (const listener of messageListeners) {
          listener(message, sender, resolve)
        }
      }),
    onMessage: {
      addListener: (listener: MessageListener) =>
        messageListeners.add(listener),
      removeListener: (listener: MessageListener) =>
        messageListeners.delete(listener)
    }
  }

  // YouTrack takes a page with chrome.runtime.id for a packaged app, so it opens no board.
  Object.assign(globalThis, {
    browser: {
      runtime,
      storage: {
        local: storageArea(started.local),
        sync: storageArea(started.sync)
      }
    }
  })
}
