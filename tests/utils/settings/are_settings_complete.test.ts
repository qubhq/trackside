import { expect, test } from "vitest"

import { areSettingsComplete } from "~/utils/settings/are_settings_complete"

const SETTINGS = {
  baseURL: "https://first.youtrack.cloud",
  youtrackToken: "first-token"
}

test("are complete with an address of YouTrack and a token", () => {
  expect(areSettingsComplete(SETTINGS)).toBe(true)
})

test.each([
  ["an address", { ...SETTINGS, baseURL: "" }],
  [
    "an address of YouTrack",
    { ...SETTINGS, baseURL: "https://first.example.com" }
  ],
  ["a token", { ...SETTINGS, youtrackToken: "" }]
])("are not complete without %s", (_, settings) => {
  expect(areSettingsComplete(settings)).toBe(false)
})
