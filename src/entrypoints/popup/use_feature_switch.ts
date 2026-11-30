import { startTransition, useActionState, useOptimistic } from "react"

import type { FeatureId } from "~/utils/features/feature_groups"

import type { SaveFeatureSwitch } from "./types"

type FeatureSwitchSave = { status: "not-requested" | "succeeded" | "failed" }

export function useFeatureSwitch(
  id: FeatureId,
  isStoredOn: boolean,
  saveFeatureSwitch: SaveFeatureSwitch
) {
  const [isOn, showSwitch] = useOptimistic(isStoredOn)
  const [save, saveSwitch] = useActionState<FeatureSwitchSave, boolean>(
    async (_, isTurnedOn) => {
      try {
        await saveFeatureSwitch(id, isTurnedOn)
      } catch (error) {
        reportError(error)
        return { status: "failed" }
      }
      return { status: "succeeded" }
    },
    { status: "not-requested" }
  )

  const turnSwitch = (isTurnedOn: boolean) =>
    startTransition(() => {
      showSwitch(isTurnedOn)
      saveSwitch(isTurnedOn)
    })

  return { isOn, hasFailed: save.status === "failed", turnSwitch }
}
