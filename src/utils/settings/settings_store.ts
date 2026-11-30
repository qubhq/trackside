import { browser } from "wxt/browser"

import type { Settings } from "~/utils/settings/types"

const STORAGE_KEYS = {
  baseURL: "base_url",
  youtrackToken: "youtrack_token"
} satisfies Record<keyof Settings, string>

export class SettingsStore {
  static async read(): Promise<Settings> {
    const stored = await browser.storage.local.get(this.storageKeys)

    return {
      baseURL: this.settingInJSON(stored[STORAGE_KEYS.baseURL]),
      youtrackToken: this.settingInJSON(stored[STORAGE_KEYS.youtrackToken])
    }
  }

  // chrome.storage leaves a key whose value is undefined as it is stored.
  static async save({ baseURL, youtrackToken }: Partial<Settings>) {
    await browser.storage.local.set({
      [STORAGE_KEYS.baseURL]: JSON.stringify(baseURL),
      [STORAGE_KEYS.youtrackToken]: JSON.stringify(youtrackToken)
    })
  }

  static listen(onChange: () => void) {
    browser.storage.local.onChanged.addListener((changes) => {
      if (this.storageKeys.some((key) => key in changes)) onChange()
    })
  }

  // Content scripts read storage.local until its access level is set.
  static async keepFromPages() {
    await browser.storage.local.setAccessLevel({
      accessLevel: "TRUSTED_CONTEXTS"
    })
  }

  static async moveOutOfSync() {
    const synced = await browser.storage.sync.get(this.storageKeys)
    if (!this.hasSetting(synced)) return

    const local = await browser.storage.local.get(this.storageKeys)
    if (!this.hasSetting(local)) await browser.storage.local.set(synced)
    await browser.storage.sync.remove(this.storageKeys)
  }

  private static get storageKeys() {
    return Object.values(STORAGE_KEYS)
  }

  private static hasSetting(stored: Record<string, unknown>) {
    return Object.values(stored).some((value) => value !== undefined)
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
