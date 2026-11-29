import { beforeEach, expect, test } from "vitest"
import { fakeBrowser } from "wxt/testing/fake-browser"

import { SettingsDraft } from "~/entrypoints/popup/settings_draft"
import { SettingsDraftStore } from "~/entrypoints/popup/settings_draft_store"

const STORED_SETTINGS = {
  baseURL: "https://first.youtrack.cloud",
  youtrackToken: "first-token"
}

const draft = new SettingsDraft(STORED_SETTINGS).withSetting(
  "youtrackToken",
  "typed-token"
)

beforeEach(() => {
  fakeBrowser.reset()
})

test("reads a draft as it was saved", async () => {
  await SettingsDraftStore.save(draft)

  expect(await SettingsDraftStore.read(STORED_SETTINGS)).toEqual(draft)
})

test("reads the stored settings without a draft", async () => {
  expect(await SettingsDraftStore.read(STORED_SETTINGS)).toEqual(
    new SettingsDraft(STORED_SETTINGS)
  )
})

test("reads the stored settings after the draft is cleared", async () => {
  await SettingsDraftStore.save(draft)

  await SettingsDraftStore.clear()

  expect(await SettingsDraftStore.read(STORED_SETTINGS)).toEqual(
    new SettingsDraft(STORED_SETTINGS)
  )
})

test.each([
  { youtrackToken: "token-from-another-device" },
  { baseURL: "https://second.youtrack.cloud" }
])(
  "reads the stored settings when they changed to %o after the draft",
  async (change) => {
    await SettingsDraftStore.save(draft)
    const changedSettings = { ...STORED_SETTINGS, ...change }

    expect(await SettingsDraftStore.read(changedSettings)).toEqual(
      new SettingsDraft(changedSettings)
    )
  }
)
