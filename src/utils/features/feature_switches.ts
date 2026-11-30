import type { FeatureId } from "~/utils/features/feature_groups"

export class FeatureSwitches {
  constructor(
    private readonly turnedSwitches: Partial<Record<FeatureId, boolean>> = {}
  ) {}

  isOn(id: FeatureId) {
    return this.turnedSwitches[id] ?? true
  }
}
