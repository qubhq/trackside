import { vi } from "vitest"
import { type Browser, browser } from "wxt/browser"
import { fakeBrowser } from "wxt/testing/fake-browser"
import { MatchPattern } from "wxt/utils/match-patterns"

type Runtime = { sendMessage: (message: unknown) => Promise<unknown> }

type Tabs = {
  query: (query: { url?: string }) => Promise<{ id?: number }[]>
  sendMessage: (tabId: number, message: unknown) => Promise<unknown>
}

const TAB_ID = 1

export class FakeMessages {
  private static readonly runtime: Runtime = browser.runtime
  private static readonly tabs: Tabs = browser.tabs

  static sendFrom(origin: string | undefined) {
    vi.spyOn(this.runtime, "sendMessage").mockImplementation((message) =>
      this.response(message, { origin })
    )
  }

  static openTab(origin: string) {
    vi.spyOn(this.tabs, "query").mockImplementation(async ({ url = "" }) =>
      new MatchPattern(url).includes(origin) ? [{ id: TAB_ID }] : []
    )
    vi.spyOn(this.tabs, "sendMessage").mockImplementation(
      async (tabId, message) => {
        if (tabId !== TAB_ID) throw new Error(`Unexpected tab ${tabId}`)
        return this.response(message, {})
      }
    )
  }

  private static async response(
    message: unknown,
    sender: Browser.runtime.MessageSender
  ) {
    const { promise: response, resolve: sendResponse } =
      Promise.withResolvers<unknown>()
    const results: unknown[] = await fakeBrowser.runtime.onMessage.trigger(
      this.inJSON(message),
      sender,
      sendResponse
    )

    return results.includes(true) ? this.inJSON(await response) : undefined
  }

  private static inJSON(message: unknown): unknown {
    return JSON.parse(JSON.stringify(message))
  }
}
