import { createRoot } from "react-dom/client"

import { SettingsStore } from "~/utils/settings/settings_store"

import { Popup } from "./popup"
import { SettingsDraft } from "./settings_draft"

const [storedSettings, storedDraft] = await Promise.all([
  SettingsStore.read(),
  SettingsDraft.read()
])

createRoot(document.getElementById("root")!).render(
  <Popup storedSettings={storedSettings} storedDraft={storedDraft} />
)
