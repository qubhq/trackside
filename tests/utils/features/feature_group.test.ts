import { expect, test } from "vitest"

import { factFeature } from "~/utils/features/fact_feature"
import { FACTS } from "~/utils/features/facts"
import { FeatureGroup } from "~/utils/features/feature_group"

const PLACE = new FeatureGroup("First place", [
  factFeature("first_state", "state"),
  factFeature("first_blocked", "blocked")
])

const OTHER_GROUP = new FeatureGroup("Other", [
  { id: "other_first", name: "First" },
  { id: "other_second", name: "Second" }
])

test("has the name and the description of a fact in its feature", () => {
  expect(factFeature("first_blocked", "blocked")).toEqual({
    id: "first_blocked",
    factId: "blocked",
    name: FACTS.blocked.name,
    description: FACTS.blocked.description
  })
})

test("has the feature of a fact", () => {
  expect(PLACE.featureOfFact("blocked")?.id).toBe("first_blocked")
})

test("has no feature of a fact that is not in the group", () => {
  expect(PLACE.featureOfFact("assignee")).toBeUndefined()
  expect(OTHER_GROUP.featureOfFact("state")).toBeUndefined()
})

test("has the ids of the features that are off by default", () => {
  const group = new FeatureGroup("Third", [
    { id: "third_on", name: "On" },
    { id: "third_off", name: "Off", isOffByDefault: true }
  ])

  expect(group.idsOffByDefault).toEqual(["third_off"])
  expect(OTHER_GROUP.idsOffByDefault).toEqual([])
})

test("is of facts when each of its features is a fact", () => {
  expect(PLACE.isOfFacts).toBe(true)
  expect(OTHER_GROUP.isOfFacts).toBe(false)
})

test("is not of facts when one of its features is not a fact", () => {
  const group = new FeatureGroup("Mixed", [
    factFeature("mixed_state", "state"),
    { id: "mixed_other", name: "Other" }
  ])

  expect(group.isOfFacts).toBe(false)
})
