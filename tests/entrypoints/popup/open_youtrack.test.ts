import { beforeEach, expect, test } from "vitest"
import { browser } from "wxt/browser"

import { OpenYoutrack } from "~/entrypoints/popup/open_youtrack"

const ISSUE_URL = "https://first.youtrack.cloud/youtrack/issue/PROJ-1/title?a=b"

beforeEach(async () => {
  await browser.windows.create({ focused: true })
})

test("has the id and the origin of the YouTrack in the active tab", async () => {
  const { id } = await browser.tabs.create({ url: ISSUE_URL, active: true })

  expect(await OpenYoutrack.tab()).toEqual({
    id,
    origin: "https://first.youtrack.cloud"
  })
})

test("has none when the YouTrack is in another tab", async () => {
  await browser.tabs.create({ url: ISSUE_URL, active: false })
  await browser.tabs.create({ url: "https://example.com/", active: true })

  expect(await OpenYoutrack.tab()).toBeNull()
})

test("has none when the address of the active tab is not readable", async () => {
  await browser.tabs.create({ active: true })

  expect(await OpenYoutrack.tab()).toBeNull()
})

test("has none when the YouTrack is in another window", async () => {
  await browser.tabs.create({ url: ISSUE_URL, active: true })
  await browser.windows.create({ focused: true })

  expect(await OpenYoutrack.tab()).toBeNull()
})
