import { expect, test } from "vitest"
import { browser } from "wxt/browser"

import { YoutrackDraft } from "~/entrypoints/popup/youtrack_draft"
import { YoutrackDraftStore } from "~/entrypoints/popup/youtrack_draft_store"
import { SavedYoutracks } from "~/utils/settings/saved_youtracks"

const FIRST = {
  origin: "https://first.youtrack.cloud",
  youtrackToken: "first-token"
}
const YOUTRACKS = new SavedYoutracks([FIRST])

test("reads a draft of a new YouTrack as it was saved", async () => {
  const draft = YoutrackDraft.ofNewYoutrack(
    "https://second.youtrack.cloud"
  ).withYoutrackToken("typed-token")
  await YoutrackDraftStore.save(draft)

  expect(await YoutrackDraftStore.read(YOUTRACKS)).toEqual(draft)
})

test("reads a draft of a token of a saved YouTrack", async () => {
  const draft = YoutrackDraft.ofToken(FIRST).withYoutrackToken("typed-token")
  await YoutrackDraftStore.save(draft)

  expect(await YoutrackDraftStore.read(YOUTRACKS)).toEqual(draft)
})

test("reads no draft of a token of a YouTrack that is not saved any more", async () => {
  await YoutrackDraftStore.save(YoutrackDraft.ofToken(FIRST))

  expect(await YoutrackDraftStore.read(new SavedYoutracks())).toBeNull()
})

test("reads no draft that was cleared, malformed or never saved", async () => {
  expect(await YoutrackDraftStore.read(YOUTRACKS)).toBeNull()

  await browser.storage.session.set({ youtrack_draft: { baseURL: 1 } })
  expect(await YoutrackDraftStore.read(YOUTRACKS)).toBeNull()

  await YoutrackDraftStore.save(YoutrackDraft.ofToken(FIRST))
  await YoutrackDraftStore.clear()
  expect(await YoutrackDraftStore.read(YOUTRACKS)).toBeNull()
})

test("keeps a draft where content scripts and other browsers cannot read it", async () => {
  await YoutrackDraftStore.save(YoutrackDraft.ofToken(FIRST))

  expect(await browser.storage.local.get()).toEqual({})
  expect(await browser.storage.sync.get()).toEqual({})
})
