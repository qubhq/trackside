import { useEffect, useState } from "react"

import { SettingsStore } from "~/utils/settings/settings_store"
import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"

import { AgileBoardSwimlanes } from "./agile_board_swimlanes"
import { IssuePageLinkedIssues } from "./issue_page_linked_issues"
import { SettingsContext } from "./settings_context"

export function IssueBadges({ pageOrigin }: { pageOrigin: string }) {
  const [settings, setSettings] = useState<Settings>()
  useEffect(() => SettingsStore.watch(setSettings), [])

  if (!settings || !areForOrigin(settings, pageOrigin)) return null

  return (
    <SettingsContext value={settings}>
      <AgileBoardSwimlanes />
      <IssuePageLinkedIssues />
    </SettingsContext>
  )
}

function areForOrigin({ baseURL, youtrackToken }: Settings, origin: string) {
  return (
    youtrackToken !== "" &&
    BaseURL.canParse(baseURL) &&
    new BaseURL(baseURL).origin === origin
  )
}
