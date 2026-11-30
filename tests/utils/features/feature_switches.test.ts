import { expect, test } from "vitest"

import { FeatureSwitches } from "~/utils/features/feature_switches"

test("has every feature on that was not turned", () => {
  expect(new FeatureSwitches().isOn("swimlane_state")).toBe(true)
})

test.each([true, false])("has a feature that was turned to %s", (isOn) => {
  const featureSwitches = new FeatureSwitches({ swimlane_state: isOn })

  expect(featureSwitches.isOn("swimlane_state")).toBe(isOn)
  expect(featureSwitches.isOn("swimlane_priority")).toBe(true)
  expect(featureSwitches.isOn("linked_issue_state")).toBe(true)
})
