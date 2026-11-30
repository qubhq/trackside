import { expect, test, vi } from "vitest"
import { browser } from "wxt/browser"

import { ConnectionCheckRequest } from "~/utils/connection/connection_check_request"

test("reaches who listens for it", async () => {
  const onSent = vi.fn()
  ConnectionCheckRequest.listen(onSent)

  ConnectionCheckRequest.send()

  await vi.waitFor(() => expect(onSent).toHaveBeenCalledOnce())
})

test("is not any other message", async () => {
  const onSent = vi.fn()
  ConnectionCheckRequest.listen(onSent)

  await browser.runtime.sendMessage("other message")

  expect(onSent).not.toHaveBeenCalled()
})

test("reports that nobody listens for it", async () => {
  const reportError = vi.spyOn(globalThis, "reportError").mockReturnValue()
  vi.spyOn(browser.runtime, "sendMessage").mockRejectedValue(
    new Error("first error")
  )

  ConnectionCheckRequest.send()

  await vi.waitFor(() => expect(reportError).toHaveBeenCalledOnce())
})
