import { browser } from "wxt/browser"

import type { Settings } from "~/utils/settings/types"

const STORAGE_KEY = "settings_draft"

type StoredDraft = { [STORAGE_KEY]?: Partial<Settings> }

export class SettingsDraft {
  static async read() {
    const stored = await browser.storage.session.get<StoredDraft>(STORAGE_KEY)

    return stored[STORAGE_KEY] ?? {}
  }

  static async save(draft: Partial<Settings>) {
    await browser.storage.session.set({ [STORAGE_KEY]: draft })
  }

  static async clear() {
    await browser.storage.session.remove(STORAGE_KEY)
  }
}
