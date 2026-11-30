import type { ComponentType } from "react"

import type {
  FeatureId,
  FeatureIdInGroup
} from "~/utils/features/feature_groups"
import type { Issue } from "~/utils/youtrack_api/types"

export type IssueBadgeProps = { issue: Issue }

export type BadgesByFeatureId<Group> = Record<
  FeatureIdInGroup<Group>,
  ComponentType<IssueBadgeProps>
>

export type FeatureBadge = {
  featureId: FeatureId
  Badge: ComponentType<IssueBadgeProps>
}
