import { useEffect, useState } from "react"

import { SettingsStore } from "~/utils/settings/settings_store"
import type { Settings } from "~/utils/settings/types"

import { AgileBoardSwimlanes } from "./agile_board_swimlanes"
import { IssuePageSubtasks } from "./issue_page_subtasks"
import { SettingsContext } from "./settings_context"

export function IssueBadges() {
  const [settings, setSettings] = useState<Settings>()
  useEffect(() => SettingsStore.watch(setSettings), [])

  if (!settings?.baseURL || !settings.youtrackToken) return null

  return (
    <SettingsContext value={settings}>
      <AgileBoardSwimlanes />
      <IssuePageSubtasks />
    </SettingsContext>
  )
}
