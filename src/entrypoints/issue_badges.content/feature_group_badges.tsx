import { use } from "react"

import type { FeatureGroup } from "~/utils/features/feature_group"
import type { FeatureId } from "~/utils/features/feature_groups"

import type { BadgeHosts } from "./badge_hosts"
import { FeatureSwitchesContext } from "./feature_switches_context"
import { HostedIssues } from "./hosted_issues"
import type { BadgesByFeatureId } from "./types"

type FeatureGroupBadgesProps<Id extends FeatureId> = {
  featureGroup: FeatureGroup<Id>
  badgesByFeatureId: BadgesByFeatureId<FeatureGroup<NoInfer<Id>>>
  badgeHosts: BadgeHosts
}

export function FeatureGroupBadges<Id extends FeatureId>({
  featureGroup,
  badgesByFeatureId,
  badgeHosts
}: FeatureGroupBadgesProps<Id>) {
  const featureSwitches = use(FeatureSwitchesContext)
  const badges = featureGroup.featureIds
    .filter((featureId) => featureSwitches.isOn(featureId))
    .map((featureId) => ({ featureId, Badge: badgesByFeatureId[featureId] }))

  return (
    badges.length > 0 && (
      <HostedIssues badgeHosts={badgeHosts} badges={badges} />
    )
  )
}
