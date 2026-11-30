import { useEffect, useState } from "react"

import { areSettingsComplete } from "~/utils/settings/are_settings_complete"
import { SettingsStore } from "~/utils/settings/settings_store"
import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"

import { AgileBoardSwimlanes } from "./agile_board_swimlanes"
import { IssuePage } from "./issue_page"
import { IssuePageLinkedIssues } from "./issue_page_linked_issues"
import { SettingsContext } from "./settings_context"

export function IssueFacts({ pageOrigin }: { pageOrigin: string }) {
  const [settings, setSettings] = useState<Settings>()
  useEffect(() => SettingsStore.watch(setSettings), [])

  if (!settings || !areForOrigin(settings, pageOrigin)) return null

  return (
    <SettingsContext value={settings}>
      <AgileBoardSwimlanes />
      <IssuePageLinkedIssues />
      <IssuePage />
    </SettingsContext>
  )
}

function areForOrigin(settings: Settings, origin: string) {
  return (
    areSettingsComplete(settings) &&
    new BaseURL(settings.baseURL).origin === origin
  )
}
