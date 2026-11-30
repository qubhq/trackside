import type { SettingsDraft } from "./settings_draft"

export type SettingsDraftSave =
  | { status: "not-requested" | "pending" | "succeeded" }
  | { status: "failed"; draft: SettingsDraft }
