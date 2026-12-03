import { browser } from "wxt/browser"
import * as z from "zod/mini"

import { type PageFailure, pageFailureSchema } from "./page_failure"

export type PageFailureRecord = { origin: string; failure: PageFailure }

const KEY_PREFIX = "page_failure_"

const recordSchema = z.object({
  origin: z.string(),
  failure: pageFailureSchema
})

export class PageFailureStore {
  static async save(tabId: number, record: PageFailureRecord | null) {
    const key = this.key(tabId)

    if (record) await browser.storage.session.set({ [key]: record })
    else await browser.storage.session.remove(key)
  }

  static async readAll() {
    const stored = await browser.storage.session.get()

    return Object.entries(stored).flatMap(([key, value]) => {
      const record = this.record(value)
      return key.startsWith(KEY_PREFIX) && record
        ? [{ tabId: Number(key.slice(KEY_PREFIX.length)), record }]
        : []
    })
  }

  static watch(
    tabId: number,
    onRecord: (record: PageFailureRecord | null) => void
  ) {
    const key = this.key(tabId)
    const { onChanged } = browser.storage.session
    const listener = (changes: Record<string, { newValue?: unknown }>) => {
      if (key in changes) onRecord(this.record(changes[key]?.newValue))
    }

    onChanged.addListener(listener)
    browser.storage.session
      .get(key)
      .then((stored) => onRecord(this.record(stored[key])), reportError)

    return () => onChanged.removeListener(listener)
  }

  private static key(tabId: number) {
    return `${KEY_PREFIX}${tabId}`
  }

  private static record(value: unknown) {
    return recordSchema.safeParse(value).data ?? null
  }
}
