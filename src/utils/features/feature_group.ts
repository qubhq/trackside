import type { Feature } from "~/utils/features/types"

export class FeatureGroup<Id extends string> {
  constructor(
    readonly name: string,
    readonly features: readonly Feature<Id>[]
  ) {}

  get featureIds() {
    return this.features.map(({ id }) => id)
  }
}
