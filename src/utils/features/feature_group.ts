import type { BadgeId } from "~/utils/features/badges"
import type { Feature } from "~/utils/features/types"

export class FeatureGroup<Id extends string> {
  constructor(
    readonly name: string,
    readonly features: readonly Feature<Id>[]
  ) {}

  get featureIds() {
    return this.features.map(({ id }) => id)
  }

  get isOfBadges() {
    return this.features.every(({ badgeId }) => badgeId !== undefined)
  }

  featureOfBadge(badgeId: BadgeId) {
    return this.features.find((feature) => feature.badgeId === badgeId)
  }
}
