import { browser } from "wxt/browser"
import * as z from "zod/mini"

import { BaseURL } from "~/utils/youtrack_api/base_url"

import { SavedYoutracks } from "./saved_youtracks"

const YOUTRACKS_KEY = "youtracks"
const LEGACY_KEYS = { baseURL: "base_url", youtrackToken: "youtrack_token" }

const storedListSchema = z.array(z.unknown())
const youtrackSchema = z.object({
  origin: z.string().check(z.refine((origin) => BaseURL.canParse(origin))),
  youtrackToken: z.string()
})

export class SettingsStore {
  static async read() {
    const { [YOUTRACKS_KEY]: stored } =
      await browser.storage.local.get(YOUTRACKS_KEY)

    return new SavedYoutracks(this.storedYoutracks(stored))
  }

  static async save(youtracks: SavedYoutracks) {
    await browser.storage.local.set({ [YOUTRACKS_KEY]: youtracks.all })
  }

  static listen(onChange: () => void) {
    browser.storage.local.onChanged.addListener((changes) => {
      if (YOUTRACKS_KEY in changes) onChange()
    })
  }

  // Content scripts read storage.local until its access level is set.
  static async keepFromPages() {
    await browser.storage.local.setAccessLevel({
      accessLevel: "TRUSTED_CONTEXTS"
    })
  }

  static async moveOutOfSync() {
    const synced = await browser.storage.sync.get(this.legacyKeys)
    if (!this.hasSetting(synced)) return

    const local = await browser.storage.local.get(this.legacyKeys)
    if (!this.hasSetting(local)) await browser.storage.local.set(synced)
    await browser.storage.sync.remove(this.legacyKeys)
  }

  static async moveIntoList() {
    const legacy = await browser.storage.local.get(this.legacyKeys)
    if (!this.hasSetting(legacy)) return

    const { [YOUTRACKS_KEY]: stored } =
      await browser.storage.local.get(YOUTRACKS_KEY)
    const baseURL = this.settingInJSON(legacy[LEGACY_KEYS.baseURL])
    if (stored === undefined && BaseURL.canParse(baseURL)) {
      await this.save(
        new SavedYoutracks([
          {
            origin: new BaseURL(baseURL).origin,
            youtrackToken: this.settingInJSON(legacy[LEGACY_KEYS.youtrackToken])
          }
        ])
      )
    }
    await browser.storage.local.remove(this.legacyKeys)
  }

  private static get legacyKeys() {
    return Object.values(LEGACY_KEYS)
  }

  private static storedYoutracks(stored: unknown) {
    if (stored === undefined) return []

    try {
      return storedListSchema
        .parse(stored)
        .flatMap((entry) => this.storedYoutrack(entry))
    } catch (error) {
      reportError(error)
      return []
    }
  }

  private static storedYoutrack(entry: unknown) {
    const { data, error } = youtrackSchema.safeParse(entry)
    if (error) reportError(error)

    return data ? [data] : []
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
