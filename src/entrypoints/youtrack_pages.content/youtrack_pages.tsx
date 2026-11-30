import { useEffect, useState } from "react"

import type { FeatureSwitches } from "~/utils/features/feature_switches"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"

import { ConnectedPage } from "./connected_page"
import { FeatureSwitchesContext } from "./feature_switches_context"
import { IssueFacts } from "./issue_facts/issue_facts"
import { SwimlaneCollapsing } from "./swimlane_collapsing/swimlane_collapsing"
import { UncategorizedRow } from "./uncategorized_cards/uncategorized_row"

export function YoutrackPages({ pageOrigin }: { pageOrigin: string }) {
  const [featureSwitches, setFeatureSwitches] = useState<FeatureSwitches>()
  useEffect(() => FeatureSwitchesStore.watch(setFeatureSwitches), [])

  if (!featureSwitches) return null

  return (
    <FeatureSwitchesContext value={featureSwitches}>
      <ConnectedPage pageOrigin={pageOrigin}>
        <IssueFacts />
        <UncategorizedRow />
      </ConnectedPage>
      <SwimlaneCollapsing />
    </FeatureSwitchesContext>
  )
}
