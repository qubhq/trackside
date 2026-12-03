import type { FeatureId } from "~/utils/features/feature_groups"

import type { SettingsDraft } from "./settings_draft"

export type SettingsDraftSave =
  | { status: "not-requested" | "pending" | "succeeded" }
  | { status: "failed"; draft: SettingsDraft }

export type SaveFeatureSwitch = (id: FeatureId, isOn: boolean) => Promise<void>

export type OpenYoutrackTab = { id: number; origin: string }
