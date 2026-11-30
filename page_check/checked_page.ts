import type { Browser, Page, Route } from "playwright"

import { PublicYoutrack } from "./public_youtrack"
import { SETTINGS_ORIGIN } from "./settings_origin"

const ISSUE_PATH = "/youtrack/api/issues/"

export class CheckedPage {
  private readonly errors: string[] = []
  private readonly requestedIssueIds = new Set<string>()

  private constructor(private readonly page: Page) {}

  static async open(browser: Browser, path: string, badgesScript: string) {
    const page = await browser.newPage()
    const checkedPage = new CheckedPage(page)

    page.on("pageerror", ({ message }) => checkedPage.errors.push(message))
    await page.route(`${SETTINGS_ORIGIN}${ISSUE_PATH}**`, (route) =>
      checkedPage.forwardIssueRequest(route)
    )
    await page.addInitScript(storeSettings, SETTINGS_ORIGIN)
    await page.goto(new URL(path, PublicYoutrack.origin).href)
    await page.addScriptTag({ content: badgesScript })

    return checkedPage
  }

  async badges() {
    const labels = await this.page.evaluate(() =>
      [...document.querySelectorAll("issue-badges")].map((element) =>
        element.shadowRoot?.querySelector("span")?.textContent.trim()
      )
    )

    return {
      issueIds: [...this.requestedIssueIds].toSorted(),
      issuesWithBadge: labels.filter(Boolean).length,
      errors: this.errors
    }
  }

  async close() {
    await this.page.close()
  }

  private async forwardIssueRequest(route: Route) {
    const { pathname, search } = new URL(route.request().url())
    const issuePath = pathname.replace(ISSUE_PATH, "")
    const [issueId = ""] = issuePath.split("/")
    this.requestedIssueIds.add(decodeURIComponent(issueId))

    const url = PublicYoutrack.resourceURL(`issues/${issuePath}`)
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

function storeSettings(settingsOrigin: string) {
  const stored = {
    base_url: JSON.stringify(settingsOrigin),
    youtrack_token: JSON.stringify("page-check")
  }
  const onChanged = { addListener() {}, removeListener() {} }
  const sync = { get: () => Promise.resolve(stored), onChanged }

  // YouTrack takes a page with chrome.runtime.id for a packaged app, so it opens no board.
  Object.assign(globalThis, {
    browser: { runtime: { id: "page-check" }, storage: { sync } }
  })
}
