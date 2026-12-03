import { beforeEach, expect, test, vi } from "vitest"
import { browser } from "wxt/browser"

import { PageFailureNotice } from "~/entrypoints/background/page_failure_notice"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { PageFailureReport } from "~/utils/page_failures/page_failure_report"
import { PageFailureStore } from "~/utils/page_failures/page_failure_store"

import { FakeMessages } from "../../support/fake_messages"

const ORIGIN = "https://first.youtrack.cloud"
const TAB_ID = FakeMessages.TAB_ID
const CLOSED_TAB_ID = TAB_ID + 1
const LOGIN_REJECTED = { origin: ORIGIN, failure: "login_rejected" } as const

beforeEach(() => {
  FakeMessages.sendFrom(ORIGIN)
  FakeMessages.openTab(ORIGIN)
  new PageFailureNotice().listen()
})

test("shows an error on the icon of the tab whose page failed, and keeps what failed", async () => {
  PageFailureReport.send("login_rejected")

  await expect.poll(tabBadgeText).toBe("!")
  expect(await browser.action.getBadgeText({})).toBe("")
  expect(await storedFailures()).toEqual([
    { tabId: TAB_ID, record: LOGIN_REJECTED }
  ])
})

test("clears the text of the tab, which shows the badge of every tab again, and forgets what failed, when its page works again", async () => {
  PageFailureReport.send("login_rejected")
  await expect.poll(tabBadgeText).toBe("!")
  const setBadgeText = vi.spyOn(browser.action, "setBadgeText")

  PageFailureReport.send(null)

  await expect.poll(tabBadgeText).toBe("")
  expect(setBadgeText).toHaveBeenCalledExactlyOnceWith({ tabId: TAB_ID })
  expect(await storedFailures()).toEqual([])
})

test("shows the latest of reports that arrive together", async () => {
  PageFailureReport.send("request_failed")
  PageFailureReport.send(null)
  PageFailureReport.send("token_rejected")

  await expect
    .poll(storedFailures)
    .toEqual([
      { tabId: TAB_ID, record: { origin: ORIGIN, failure: "token_rejected" } }
    ])
  expect(await tabBadgeText()).toBe("!")
})

test("keeps what failed, but shows nothing on the icon, while the errors on the icon are off", async () => {
  await FeatureSwitchesStore.save("toolbar_connection_error", false)

  PageFailureReport.send("login_rejected")

  await expect
    .poll(storedFailures)
    .toEqual([{ tabId: TAB_ID, record: LOGIN_REJECTED }])
  expect(await tabBadgeText()).toBe("")
})

test("shows what failed when the errors on the icon are turned on, and removes it when they are turned off", async () => {
  await FeatureSwitchesStore.save("toolbar_connection_error", false)
  PageFailureReport.send("login_rejected")
  await expect.poll(storedFailures).not.toEqual([])

  await FeatureSwitchesStore.save("toolbar_connection_error", true)
  await expect.poll(tabBadgeText).toBe("!")

  await FeatureSwitchesStore.save("toolbar_connection_error", false)
  await expect.poll(tabBadgeText).toBe("")
})

test("forgets what failed in a tab that was closed when the errors on the icon are turned", async () => {
  await PageFailureStore.save(CLOSED_TAB_ID, LOGIN_REJECTED)

  await FeatureSwitchesStore.save("toolbar_connection_error", false)

  await expect.poll(storedFailures).toEqual([])
})

function tabBadgeText() {
  return browser.action.getBadgeText({ tabId: TAB_ID })
}

function storedFailures() {
  return PageFailureStore.readAll()
}
