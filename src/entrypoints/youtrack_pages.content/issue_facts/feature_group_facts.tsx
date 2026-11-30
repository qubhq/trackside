import { use } from "react"

import type { FeatureGroup } from "~/utils/features/feature_group"
import type { FeatureId } from "~/utils/features/feature_groups"

import { FeatureSwitchesContext } from "../feature_switches_context"
import type { PageHosts } from "../page_hosts"
import { HostedIssues } from "./hosted_issues"
import type { FactsByFeatureId } from "./types"

type FeatureGroupFactsProps<Id extends FeatureId> = {
  featureGroup: FeatureGroup<Id>
  factsByFeatureId: Partial<FactsByFeatureId<FeatureGroup<NoInfer<Id>>>>
  hosts: PageHosts
}

export function FeatureGroupFacts<Id extends FeatureId>({
  featureGroup,
  factsByFeatureId,
  hosts
}: FeatureGroupFactsProps<Id>) {
  const featureSwitches = use(FeatureSwitchesContext)
  const facts = featureGroup.featureIds
    .filter((featureId) => featureSwitches.isOn(featureId))
    .flatMap((featureId) => {
      const Fact = factsByFeatureId[featureId]
      return Fact ? [{ featureId, Fact }] : []
    })

  return facts.length > 0 && <HostedIssues hosts={hosts} facts={facts} />
}
