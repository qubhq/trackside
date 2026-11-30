import { beforeEach, expect, test, vi } from "vitest"
import { browser } from "wxt/browser"

import { SettingsChange } from "~/utils/settings/settings_change"

import { FakeMessages } from "../../support/fake_messages"

beforeEach(() => {
  FakeMessages.openTab("https://first.youtrack.cloud")
})

test("is announced to the pages of YouTrack", async () => {
  const onChange = vi.fn()
  SettingsChange.listen(onChange)

  await SettingsChange.announceToPages()

  expect(onChange).toHaveBeenCalledOnce()
})

test("is not announced to the pages of another site", async () => {
  FakeMessages.openTab("https://youtrack.cloud.example.com")
  const onChange = vi.fn()
  SettingsChange.listen(onChange)

  await SettingsChange.announceToPages()

  expect(onChange).not.toHaveBeenCalled()
})

test("is announced although a tab has no content script", async () => {
  vi.spyOn(browser.tabs, "sendMessage").mockRejectedValue(
    new Error("Receiving end does not exist.")
  )

  await expect(SettingsChange.announceToPages()).resolves.toBeUndefined()
})

test("is not any other message", async () => {
  const onChange = vi.fn()
  SettingsChange.listen(onChange)

  await browser.tabs.sendMessage(1, "other message")

  expect(onChange).not.toHaveBeenCalled()
})

test("calls nobody who stopped listening", async () => {
  const onChange = vi.fn()
  const endListening = SettingsChange.listen(onChange)

  endListening()
  await SettingsChange.announceToPages()

  expect(onChange).not.toHaveBeenCalled()
})

test("lets a content script that lost the extension APIs stop listening", () => {
  const endListening = SettingsChange.listen(vi.fn())
  vi.spyOn(browser, "runtime", "get").mockReturnValue(undefined!)

  expect(endListening).not.toThrow()
})
