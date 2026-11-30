import { browser } from "wxt/browser"

import type { Settings } from "~/utils/settings/types"
import { SyncStorage } from "~/utils/sync_storage/sync_storage"

const STORAGE_KEYS = {
  baseURL: "base_url",
  youtrackToken: "youtrack_token"
} satisfies Record<keyof Settings, string>

export class SettingsStore {
  static async read(): Promise<Settings> {
    const stored = await browser.storage.sync.get(this.storageKeys)

    return {
      baseURL: this.settingInJSON(stored[STORAGE_KEYS.baseURL]),
      youtrackToken: this.settingInJSON(stored[STORAGE_KEYS.youtrackToken])
    }
  }

  // chrome.storage leaves a key whose value is undefined as it is stored.
  static async save({ baseURL, youtrackToken }: Partial<Settings>) {
    await browser.storage.sync.set({
      [STORAGE_KEYS.baseURL]: JSON.stringify(baseURL),
      [STORAGE_KEYS.youtrackToken]: JSON.stringify(youtrackToken)
    })
  }

  static watch(onSettings: (settings: Settings) => void) {
    return SyncStorage.watch(this.storageKeys, () => this.read(), onSettings)
  }

  static listen(onChange: () => void) {
    return SyncStorage.listen(this.storageKeys, onChange)
  }

  private static get storageKeys() {
    return Object.values(STORAGE_KEYS)
  }

  private static settingInJSON(json: unknown): string {
    if (typeof json !== "string") return ""

    try {
      const setting: unknown = JSON.parse(json)
      return typeof setting === "string" ? setting : ""
    } catch (error) {
      reportError(error)
      return ""
    }
  }
}
