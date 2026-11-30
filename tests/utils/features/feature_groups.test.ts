import { expect, test } from "vitest"

import { FEATURE_GROUPS } from "~/utils/features/feature_groups"

const groups = Object.values(FEATURE_GROUPS)

test("has every feature in one group", () => {
  const ids = groups.flatMap((group): string[] => group.featureIds)

  expect(ids).toEqual([...new Set(ids)])
})

test.each(groups)("has no two features with one name in $name", (group) => {
  const names = group.features.map(({ name }) => name)

  expect(names).toEqual([...new Set(names)])
})

test.each(groups)("has only facts, or none, in $name", (group) => {
  const isFact = group.features.map(({ factId }) => factId !== undefined)

  expect(new Set(isFact).size).toBe(1)
})
