import { type BadgeId, BADGES } from "~/utils/features/badges"
import type { Feature } from "~/utils/features/types"

export function badgeFeature<Id extends string>(
  id: Id,
  badgeId: BadgeId
): Feature<Id> {
  return { id, badgeId, ...BADGES[badgeId] }
}
