import { browser } from "wxt/browser"

import { BaseURL } from "~/utils/youtrack_api/base_url"

import type { OpenYoutrackTab } from "./types"

export class OpenYoutrack {
  static async tab(): Promise<OpenYoutrackTab | null> {
    const [tab] = await browser.tabs.query({
      active: true,
      currentWindow: true
    })

    return tab?.id !== undefined && tab.url && BaseURL.canParse(tab.url)
      ? { id: tab.id, origin: new BaseURL(tab.url).origin }
      : null
  }
}
