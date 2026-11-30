import type { ComponentType } from "react"

import type {
  FeatureId,
  FeatureIdInGroup
} from "~/utils/features/feature_groups"
import type { Issue } from "~/utils/youtrack_api/types"

export type IssueFactProps = { issue: Issue }

export type FactsByFeatureId<Group> = Record<
  FeatureIdInGroup<Group>,
  ComponentType<IssueFactProps>
>

export type FeatureFact = {
  featureId: FeatureId
  Fact: ComponentType<IssueFactProps>
}
