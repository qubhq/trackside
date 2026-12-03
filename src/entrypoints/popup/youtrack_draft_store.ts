import { browser } from "wxt/browser"
import * as z from "zod/mini"

import type { SavedYoutracks } from "~/utils/settings/saved_youtracks"

import { YoutrackDraft } from "./youtrack_draft"

const STORAGE_KEY = "youtrack_draft"

const draftSchema = z.object({
  savedOrigin: z.nullable(z.string()),
  baseURL: z.string(),
  youtrackToken: z.string()
})

export class YoutrackDraftStore {
  static async read(youtracks: SavedYoutracks) {
    const { [STORAGE_KEY]: stored } =
      await browser.storage.session.get(STORAGE_KEY)
    const { data } = draftSchema.safeParse(stored)
    if (!data) return null

    const isOfYoutracks =
      data.savedOrigin === null || youtracks.of(data.savedOrigin) !== null
    return isOfYoutracks
      ? new YoutrackDraft(data.savedOrigin, data.baseURL, data.youtrackToken)
      : null
  }

  static async save({ savedOrigin, baseURL, youtrackToken }: YoutrackDraft) {
    await browser.storage.session.set({
      [STORAGE_KEY]: { savedOrigin, baseURL, youtrackToken }
    })
  }

  static async clear() {
    await browser.storage.session.remove(STORAGE_KEY)
  }
}
