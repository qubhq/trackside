import { browser } from "wxt/browser"

import type { Settings } from "~/utils/settings/types"

import { SettingsDraft } from "./settings_draft"

const STORAGE_KEY = "settings_draft"

type StoredDraft = { storedSettings: Settings; settings: Settings }

export class SettingsDraftStore {
  static async read(storedSettings: Settings) {
    const { [STORAGE_KEY]: storedDraft } = await browser.storage.session.get<{
      [STORAGE_KEY]?: StoredDraft
    }>(STORAGE_KEY)
    const draft =
      storedDraft &&
      new SettingsDraft(storedDraft.storedSettings, storedDraft.settings)

    return draft?.isOfStoredSettings(storedSettings)
      ? draft
      : new SettingsDraft(storedSettings)
  }

  static async save({ storedSettings, settings }: SettingsDraft) {
    const storedDraft: StoredDraft = { storedSettings, settings }
    await browser.storage.session.set({ [STORAGE_KEY]: storedDraft })
  }

  static async clear() {
    await browser.storage.session.remove(STORAGE_KEY)
  }
}
