import { FEATURE_GROUPS, type FeatureId } from "~/utils/features/feature_groups"

const IDS_OFF_BY_DEFAULT: ReadonlySet<FeatureId> = new Set(
  Object.values(FEATURE_GROUPS).flatMap(
    ({ idsOffByDefault }): FeatureId[] => idsOffByDefault
  )
)

export class FeatureSwitches {
  constructor(
    private readonly turnedSwitches: Partial<Record<FeatureId, boolean>> = {}
  ) {}

  isOn(id: FeatureId) {
    return this.turnedSwitches[id] ?? !IDS_OFF_BY_DEFAULT.has(id)
  }
}
