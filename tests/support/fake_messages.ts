import { vi } from "vitest"
import { type Browser, browser } from "wxt/browser"
import { fakeBrowser } from "wxt/testing/fake-browser"
import { MatchPattern } from "wxt/utils/match-patterns"

type Runtime = { sendMessage: (message: unknown) => Promise<unknown> }

type Tabs = {
  query: (query: { url?: string }) => Promise<{ id?: number }[]>
  sendMessage: (tabId: number, message: unknown) => Promise<unknown>
}

export class FakeMessages {
  static readonly TAB_ID = 1

  private static readonly runtime: Runtime = browser.runtime
  private static readonly tabs: Tabs = browser.tabs

  static sendFrom(origin: string | undefined) {
    const tab: Browser.tabs.Tab = {
      id: this.TAB_ID,
      index: 0,
      windowId: 1,
      active: true,
      highlighted: true,
      // oxlint-disable-next-line typescript/no-deprecated -- Browser.tabs.Tab requires it
      selected: true,
      pinned: false,
      incognito: false,
      discarded: false,
      autoDiscardable: true,
      frozen: false,
      groupId: -1,
      lastAccessed: 0
    }
    vi.spyOn(this.runtime, "sendMessage").mockImplementation((message) =>
      this.response(message, { origin, tab })
    )
  }

  static openTab(origin: string) {
    vi.spyOn(this.tabs, "query").mockImplementation(async ({ url }) =>
      url === undefined || new MatchPattern(url).includes(origin)
        ? [{ id: this.TAB_ID }]
        : []
    )
    vi.spyOn(this.tabs, "sendMessage").mockImplementation(
      async (tabId, message) => {
        if (tabId !== this.TAB_ID) throw new Error(`Unexpected tab ${tabId}`)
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
