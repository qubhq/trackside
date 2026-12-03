import { browser } from "wxt/browser"

const ERROR_COLOR = "#cc3645"

export class ErrorBadge {
  static async show(tabId?: number) {
    await browser.action.setBadgeBackgroundColor({ tabId, color: ERROR_COLOR })
    await browser.action.setBadgeText({ tabId, text: "!" })
  }
}
