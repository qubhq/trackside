import { useEffect, useState } from "react"

import type { FeatureSwitches } from "~/utils/features/feature_switches"
import { FeatureSwitchesStore } from "~/utils/features/feature_switches_store"

import { FeatureSwitchesContext } from "./feature_switches_context"
import { IssueFacts } from "./issue_facts/issue_facts"

export function YoutrackPages({ pageOrigin }: { pageOrigin: string }) {
  const [featureSwitches, setFeatureSwitches] = useState<FeatureSwitches>()
  useEffect(() => FeatureSwitchesStore.watch(setFeatureSwitches), [])

  if (!featureSwitches) return null

  return (
    <FeatureSwitchesContext value={featureSwitches}>
      <IssueFacts pageOrigin={pageOrigin} />
    </FeatureSwitchesContext>
  )
}
