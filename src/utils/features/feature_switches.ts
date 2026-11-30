import type { FeatureId } from "~/utils/features/feature_groups"

export class FeatureSwitches {
  private readonly turnedOffIds: ReadonlySet<FeatureId>

  constructor(turnedOffIds: Iterable<FeatureId> = []) {
    this.turnedOffIds = new Set(turnedOffIds)
  }

  isOn(id: FeatureId) {
    return !this.turnedOffIds.has(id)
  }
}
