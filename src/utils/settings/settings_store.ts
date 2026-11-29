import { browser } from "wxt/browser"

import type { Settings } from "~/utils/settings/types"

const STORAGE_KEYS = {
  baseURL: "base_url",
  youtrackToken: "youtrack_token"
} satisfies Record<keyof Settings, string>

export class SettingsStore {
  static async read(): Promise<Settings> {
    const stored = await browser.storage.sync.get(Object.values(STORAGE_KEYS))

    return {
      baseURL: this.settingInJSON(stored[STORAGE_KEYS.baseURL]),
      youtrackToken: this.settingInJSON(stored[STORAGE_KEYS.youtrackToken])
    }
  }

  static async save(settings: Partial<Settings>) {
    const names = Object.keys(settings) as (keyof Settings)[]
    const settingsInJSON = names.map((name) => [
      STORAGE_KEYS[name],
      JSON.stringify(settings[name])
    ])

    await browser.storage.sync.set(Object.fromEntries(settingsInJSON))
  }

  static watch(onSettings: (settings: Settings) => void) {
    const { onChanged } = browser.storage.sync
    const emitSettings = () => {
      this.read().then(onSettings).catch(reportError)
    }

    onChanged.addListener(emitSettings)
    emitSettings()

    return () => onChanged.removeListener(emitSettings)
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
