import type { FeatureId } from "~/utils/features/feature_groups"
import type { User } from "~/utils/youtrack_api/types"

import type { YoutrackDraft } from "./youtrack_draft"

export type YoutrackSave =
  | { status: "not-requested" | "pending" | "succeeded" }
  | { status: "failed"; draft: YoutrackDraft }

export type SaveFeatureSwitch = (id: FeatureId, isOn: boolean) => Promise<void>

export type OpenYoutrackTab = { id: number; origin: string }

export type Connection =
  | { status: "connected"; user: User }
  | { status: "rejected" | "not_found" | "failed" }
