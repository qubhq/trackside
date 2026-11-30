import { browser } from "wxt/browser"

const MESSAGE = "check_connection"

export class ConnectionCheckRequest {
  static send() {
    browser.runtime.sendMessage(MESSAGE).catch(reportError)
  }

  static listen(onSent: () => void) {
    browser.runtime.onMessage.addListener((message: unknown) => {
      if (message === MESSAGE) onSent()
    })
  }
}
