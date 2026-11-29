import { createRoot } from "react-dom/client"

import { SettingsStore } from "~/utils/settings/settings_store"

import { SettingsDraftForm } from "./settings_draft_form"
import { SettingsDraftStore } from "./settings_draft_store"

const storedSettings = await SettingsStore.read()
const storedDraft = await SettingsDraftStore.read(storedSettings)

createRoot(document.getElementById("root")!).render(
  <SettingsDraftForm storedDraft={storedDraft} />
)
