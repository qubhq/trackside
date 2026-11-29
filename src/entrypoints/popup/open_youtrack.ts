import { browser } from "wxt/browser"

import { BaseURL } from "~/utils/youtrack_api/base_url"

export class OpenYoutrack {
  static async origin(): Promise<string | null> {
    const [tab] = await browser.tabs.query({
      active: true,
      currentWindow: true
    })

    return tab?.url && BaseURL.canParse(tab.url)
      ? new BaseURL(tab.url).origin
      : null
  }
}
