import { expect, test } from "vitest"

import { FEATURE_GROUPS } from "~/utils/features/feature_groups"
import { FeatureSwitches } from "~/utils/features/feature_switches"

test("has the features that were not turned as they are by default", () => {
  const featureSwitches = new FeatureSwitches()
  const groups = Object.values(FEATURE_GROUPS)

  expect(
    groups.flatMap(({ featureIds }) =>
      featureIds.filter((id) => !featureSwitches.isOn(id))
    )
  ).toEqual(["collapse_resolved_swimlanes", "collapse_empty_swimlanes"])
})

test.each([
  ["swimlane_state", true],
  ["swimlane_state", false],
  ["collapse_empty_swimlanes", true],
  ["collapse_empty_swimlanes", false]
] as const)("has %s as it was turned, to %s", (id, isOn) => {
  const featureSwitches = new FeatureSwitches({ [id]: isOn })

  expect(featureSwitches.isOn(id)).toBe(isOn)
  expect(featureSwitches.isOn("swimlane_priority")).toBe(true)
  expect(featureSwitches.isOn("collapse_resolved_swimlanes")).toBe(false)
})
