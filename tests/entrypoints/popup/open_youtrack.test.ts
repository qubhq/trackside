import { beforeEach, expect, test } from "vitest"
import { browser } from "wxt/browser"

import { OpenYoutrack } from "~/entrypoints/popup/open_youtrack"

const ISSUE_URL = "https://first.youtrack.cloud/youtrack/issue/PROJ-1/title?a=b"

beforeEach(async () => {
  await browser.windows.create({ focused: true })
})

test("has the origin of the YouTrack in the active tab", async () => {
  await browser.tabs.create({ url: ISSUE_URL, active: true })

  expect(await OpenYoutrack.origin()).toBe("https://first.youtrack.cloud")
})

test("has no origin when the YouTrack is in another tab", async () => {
  await browser.tabs.create({ url: ISSUE_URL, active: false })
  await browser.tabs.create({ url: "https://example.com/", active: true })

  expect(await OpenYoutrack.origin()).toBeNull()
})

test("has no origin when the address of the active tab is not readable", async () => {
  await browser.tabs.create({ active: true })

  expect(await OpenYoutrack.origin()).toBeNull()
})

test("has no origin when the YouTrack is in another window", async () => {
  await browser.tabs.create({ url: ISSUE_URL, active: true })
  await browser.windows.create({ focused: true })

  expect(await OpenYoutrack.origin()).toBeNull()
})
