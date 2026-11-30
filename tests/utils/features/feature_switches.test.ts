import { expect, test } from "vitest"

import { FeatureSwitches } from "~/utils/features/feature_switches"

test("has every feature on that is not turned off", () => {
  expect(new FeatureSwitches().isOn("swimlane_state")).toBe(true)
})

test("has only the feature off that is turned off", () => {
  const featureSwitches = new FeatureSwitches(["swimlane_state"])

  expect(featureSwitches.isOn("swimlane_state")).toBe(false)
  expect(featureSwitches.isOn("swimlane_priority")).toBe(true)
  expect(featureSwitches.isOn("linked_issue_state")).toBe(true)
})
