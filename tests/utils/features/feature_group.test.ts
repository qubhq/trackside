import { expect, test } from "vitest"

import { badgeFeature } from "~/utils/features/badge_feature"
import { BADGES } from "~/utils/features/badges"
import { FeatureGroup } from "~/utils/features/feature_group"

const BADGE_GROUP = new FeatureGroup("First place", [
  badgeFeature("first_state", "state"),
  badgeFeature("first_blocked", "blocked")
])

const OTHER_GROUP = new FeatureGroup("Other", [
  { id: "other_first", name: "First" },
  { id: "other_second", name: "Second" }
])

test("has the name and the description of a badge in its feature", () => {
  expect(badgeFeature("first_blocked", "blocked")).toEqual({
    id: "first_blocked",
    badgeId: "blocked",
    name: BADGES.blocked.name,
    description: BADGES.blocked.description
  })
})

test("has the feature of a badge", () => {
  expect(BADGE_GROUP.featureOfBadge("blocked")?.id).toBe("first_blocked")
})

test("has no feature of a badge that is not in the group", () => {
  expect(BADGE_GROUP.featureOfBadge("assignee")).toBeUndefined()
  expect(OTHER_GROUP.featureOfBadge("state")).toBeUndefined()
})

test("is of badges when each of its features is a badge", () => {
  expect(BADGE_GROUP.isOfBadges).toBe(true)
  expect(OTHER_GROUP.isOfBadges).toBe(false)
})
