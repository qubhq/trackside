import { expect, test } from "vitest"

import { SettingsDraft } from "~/entrypoints/popup/settings_draft"

const STORED_SETTINGS = {
  baseURL: "https://first.youtrack.cloud",
  youtrackToken: "first-token"
}

const draft = new SettingsDraft(STORED_SETTINGS)

test("has no changes to the stored settings", () => {
  expect(draft.settings).toEqual(STORED_SETTINGS)
  expect(draft.changedSettings).toEqual({})
  expect(draft.hasChanges).toBe(false)
})

test.each([
  ["baseURL", "https://second.youtrack.cloud"],
  ["youtrackToken", "second-token"]
] as const)("has only the %s that was typed as a change", (name, setting) => {
  const changedDraft = draft.withSetting(name, setting)

  expect(changedDraft.settings).toEqual({ ...STORED_SETTINGS, [name]: setting })
  expect(changedDraft.changedSettings).toEqual({ [name]: setting })
  expect(changedDraft.hasChanges).toBe(true)
})

test("has no changes after the stored setting is typed again", () => {
  const changedDraft = draft
    .withSetting("youtrackToken", "second-token")
    .withSetting("youtrackToken", STORED_SETTINGS.youtrackToken)

  expect(changedDraft.hasChanges).toBe(false)
})
