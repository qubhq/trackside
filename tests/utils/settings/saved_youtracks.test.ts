import { expect, test } from "vitest"

import { SavedYoutracks } from "~/utils/settings/saved_youtracks"

const FIRST = { origin: "https://first.youtrack.cloud", youtrackToken: "first" }
const SECOND = { origin: "https://second.youtrack.cloud", youtrackToken: "" }
const THIRD = { origin: "https://third.youtrack.cloud", youtrackToken: "third" }

const YOUTRACKS = new SavedYoutracks([FIRST, SECOND, THIRD])

test("has the first YouTrack as its default", () => {
  expect(YOUTRACKS.default).toBe(FIRST)
  expect(new SavedYoutracks().default).toBeNull()
})

test("has the YouTracks with a token", () => {
  expect(YOUTRACKS.withTokens).toEqual([FIRST, THIRD])
})

test("finds a YouTrack by its origin", () => {
  expect(YOUTRACKS.of(SECOND.origin)).toBe(SECOND)
  expect(YOUTRACKS.of("https://other.youtrack.cloud")).toBeNull()
})

test("adds a new YouTrack after the others", () => {
  const fourth = { origin: "https://fourth.youtrack.cloud", youtrackToken: "" }

  expect(YOUTRACKS.saved(fourth).all).toEqual([FIRST, SECOND, THIRD, fourth])
})

test("changes a saved YouTrack where it is", () => {
  const second = { ...SECOND, youtrackToken: "second" }

  expect(YOUTRACKS.saved(second).all).toEqual([FIRST, second, THIRD])
})

test("removes a YouTrack", () => {
  expect(YOUTRACKS.removed(SECOND.origin).all).toEqual([FIRST, THIRD])
})

test("makes a YouTrack the default, and keeps the order of the others", () => {
  expect(YOUTRACKS.madeDefault(THIRD.origin).all).toEqual([
    THIRD,
    FIRST,
    SECOND
  ])
})

test("changes nothing for a YouTrack that is not saved", () => {
  const origin = "https://other.youtrack.cloud"

  expect(YOUTRACKS.removed(origin).all).toEqual(YOUTRACKS.all)
  expect(YOUTRACKS.madeDefault(origin).all).toEqual(YOUTRACKS.all)
})
