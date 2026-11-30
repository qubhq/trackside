import { browser } from "wxt/browser"

import { YOUTRACK_CLOUD_PATTERN } from "~/utils/youtrack_api/youtrack_cloud_pattern"

const MESSAGE = "settings_changed"

export class SettingsChange {
  static async announceToPages() {
    const tabs = await browser.tabs.query({ url: YOUTRACK_CLOUD_PATTERN })

    await Promise.allSettled(
      tabs.map(async ({ id }) => {
        if (id !== undefined) await browser.tabs.sendMessage(id, MESSAGE)
      })
    )
  }

  static listen(onChange: () => void) {
    const { onMessage } = browser.runtime
    const listener = (message: unknown) => {
      if (message === MESSAGE) onChange()
    }

    onMessage.addListener(listener)

    return () => onMessage.removeListener(listener)
  }
}
