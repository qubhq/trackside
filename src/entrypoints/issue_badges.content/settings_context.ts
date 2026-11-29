import { createContext } from "react"

import type { Settings } from "~/utils/settings/types"

export const SettingsContext = createContext<Settings>({
  baseURL: "",
  youtrackToken: ""
})
