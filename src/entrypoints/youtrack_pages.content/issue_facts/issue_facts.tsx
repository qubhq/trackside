import { useEffect, useState } from "react"

import type { FeatureSwitches } from "~/utils/features/feature_switches"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"
import { areSettingsComplete } from "~/utils/settings/are_settings_complete"
import { SettingsStore } from "~/utils/settings/settings_store"
import type { Settings } from "~/utils/settings/types"
import { BaseURL } from "~/utils/youtrack_api/base_url"

import { FeatureSwitchesContext } from "../feature_switches_context"
import { AgileBoardSwimlanes } from "./agile_board_swimlanes"
import { IssuePage } from "./issue_page"
import { IssuePageLinkedIssues } from "./issue_page_linked_issues"
import { SettingsContext } from "./settings_context"

export function IssueFacts({ pageOrigin }: { pageOrigin: string }) {
  const [settings, setSettings] = useState<Settings>()
  useEffect(() => SettingsStore.watch(setSettings), [])
  const [featureSwitches, setFeatureSwitches] = useState<FeatureSwitches>()
  useEffect(() => FeatureSwitchesStore.watch(setFeatureSwitches), [])

  if (!settings || !featureSwitches) return null
  if (!areForOrigin(settings, pageOrigin)) return null

  return (
    <SettingsContext value={settings}>
      <FeatureSwitchesContext value={featureSwitches}>
        <AgileBoardSwimlanes />
        <IssuePageLinkedIssues />
        <IssuePage />
      </FeatureSwitchesContext>
    </SettingsContext>
  )
}

function areForOrigin(settings: Settings, origin: string) {
  return (
    areSettingsComplete(settings) &&
    new BaseURL(settings.baseURL).origin === origin
  )
}
