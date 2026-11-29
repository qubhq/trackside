import { createRoot } from "react-dom/client"

import { SettingsStore } from "~/utils/settings/settings_store"

import { Popup } from "./popup"
import { SettingsDraftStore } from "./settings_draft_store"

const storedSettings = await SettingsStore.read()
const storedDraft = await SettingsDraftStore.read(storedSettings)

createRoot(document.getElementById("root")!).render(
  <Popup storedDraft={storedDraft} />
)
