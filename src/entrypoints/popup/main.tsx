import { createRoot } from "react-dom/client"

import { SettingsStore } from "~/utils/settings/settings_store"

import { Popup } from "./popup"

const storedSettings = await SettingsStore.read()

createRoot(document.getElementById("root")!).render(
  <Popup storedSettings={storedSettings} />
)
