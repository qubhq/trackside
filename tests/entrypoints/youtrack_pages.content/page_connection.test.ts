import { beforeEach, expect, test, vi } from "vitest"

import { PageConnection } from "~/entrypoints/youtrack_pages.content/page_connection"
import { CONNECTED_PAGE_REQUEST } from "~/utils/page_requests/connected_page_request"
import { SettingsChange } from "~/utils/settings/settings_change"

import { FakeMessages } from "../../support/fake_messages"

beforeEach(() => FakeMessages.openTab("https://first.youtrack.cloud"))

test("emits whether the page is connected, again with a new revision when the settings change", async () => {
  const onConnection = vi.fn()
  vi.spyOn(CONNECTED_PAGE_REQUEST, "send")
    .mockResolvedValueOnce(false)
    .mockResolvedValueOnce(true)

  PageConnection.watch(onConnection)
  await vi.waitFor(() => expect(onConnection).toHaveBeenCalledOnce())
  await SettingsChange.announceToPages()

  await vi.waitFor(() => expect(onConnection).toHaveBeenCalledTimes(2))
  expect(onConnection.mock.calls).toEqual([
    [{ isConnected: false, revision: 1 }],
    [{ isConnected: true, revision: 2 }]
  ])
})

test("emits no answer that a later one overtook", async () => {
  const onConnection = vi.fn()
  const firstAnswer = Promise.withResolvers<boolean>()
  const secondAnswer = Promise.withResolvers<boolean>()
  vi.spyOn(CONNECTED_PAGE_REQUEST, "send")
    .mockReturnValueOnce(firstAnswer.promise)
    .mockReturnValueOnce(secondAnswer.promise)
  PageConnection.watch(onConnection)
  await SettingsChange.announceToPages()

  secondAnswer.resolve(true)
  await vi.waitFor(() => expect(onConnection).toHaveBeenCalledOnce())
  firstAnswer.resolve(false)
  await firstAnswer.promise

  expect(onConnection).toHaveBeenCalledExactlyOnceWith({
    isConnected: true,
    revision: 2
  })
})

test("reports an answer that does not come, and asks again when the settings change", async () => {
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  const answerError = new Error("first error")
  const onConnection = vi.fn()
  vi.spyOn(CONNECTED_PAGE_REQUEST, "send")
    .mockRejectedValueOnce(answerError)
    .mockResolvedValueOnce(true)

  PageConnection.watch(onConnection)
  await vi.waitFor(() =>
    expect(reportError).toHaveBeenCalledExactlyOnceWith(answerError)
  )
  await SettingsChange.announceToPages()

  await vi.waitFor(() =>
    expect(onConnection).toHaveBeenCalledExactlyOnceWith({
      isConnected: true,
      revision: 2
    })
  )
})

test("asks nothing after the watch ends", async () => {
  const send = vi.spyOn(CONNECTED_PAGE_REQUEST, "send").mockResolvedValue(true)
  const endWatch = PageConnection.watch(vi.fn())

  endWatch()
  await SettingsChange.announceToPages()

  expect(send).toHaveBeenCalledOnce()
})
