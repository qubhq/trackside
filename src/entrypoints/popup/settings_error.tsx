import type { ReactNode } from "react"

import "./settings_error.css"

export function SettingsError({ children }: { children: ReactNode }) {
  return <span className="settings-error">{children}</span>
}
