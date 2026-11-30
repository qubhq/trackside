import type { FactId } from "~/utils/features/facts"
import type { Feature } from "~/utils/features/types"

export class FeatureGroup<Id extends string> {
  constructor(
    readonly name: string,
    readonly features: readonly Feature<Id>[]
  ) {}

  get featureIds() {
    return this.features.map(({ id }) => id)
  }

  get idsOffByDefault() {
    return this.features
      .filter(({ isOffByDefault }) => isOffByDefault)
      .map(({ id }) => id)
  }

  get isOfFacts() {
    return this.features.every(({ factId }) => factId !== undefined)
  }

  featureOfFact(factId: FactId) {
    return this.features.find((feature) => feature.factId === factId)
  }
}
